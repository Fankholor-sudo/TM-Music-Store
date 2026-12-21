
import { createClient } from "npm:@supabase/supabase-js@2";
import { sendConfirmationEmail } from "../_shared/order-email.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage",
};

const json = (body: unknown, status = 200) => {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return json({ received: false }, 405);
  }

  try {
    // Read the raw body. Paystack's signature must be checked
    // against the original request body, not parsed JSON.
    const body = await req.text();

    const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
    const signature = req.headers.get("x-paystack-signature");

    if (!secret) {
      console.error("Paystack webhook: Missing secret key");
      return json({ received: false }, 500);
    }

    if (!signature) {
      return json({ received: false }, 401);
    }

    // Authenticate the webhook before processing it.
    const signatureIsValid = await validSignature(
      body,
      signature,
      secret,
    );

    if (!signatureIsValid) {
      console.warn("Paystack webhook: Invalid signature");
      return json({ received: false }, 401);
    }

    // Parse and validate the webhook payload.
    let event: any;

    try {
      event = JSON.parse(body);
    } catch {
      return json({ received: false }, 400);
    }

    if (
      !event ||
      typeof event !== "object" ||
      Array.isArray(event) ||
      typeof event.event !== "string" ||
      !event.data ||
      typeof event.data !== "object"
    ) {
      return json({ received: false }, 400);
    }

    const eventData = event.data;

    // Refund events can include the transaction reference
    // inside a nested transaction object.
    const reference =
      typeof eventData.reference === "string"
        ? eventData.reference.trim()
        : typeof eventData.transaction?.reference === "string"
          ? eventData.transaction.reference.trim()
          : "";

    if (!reference) {
      // Valid event, but nothing we can associate with an order.
      return json({ received: true });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Paystack webhook: Missing Supabase configuration");
      return json({ received: false }, 500);
    }

    const supabase = createClient<any>(
      supabaseUrl,
      serviceRoleKey,
    );

    // Find the corresponding order.
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();

    if (orderError) {
      console.error("Paystack webhook: Order lookup failed", {
        reference,
        error: orderError.message,
      });

      return json({ received: false }, 500);
    }

    if (!order) {
      console.warn("Paystack webhook: No matching order", {
        reference,
      });

      // Acknowledge unknown references to avoid unnecessary retries.
      return json({ received: true });
    }

    // --------------------------------------------------
    // SUCCESSFUL PAYMENT
    // --------------------------------------------------
    if (event.event === "charge.success") {
      // Already paid: safely acknowledge duplicate webhooks.
      if (order.payment_status === "paid") {
        return json({ received: true });
      }

      // Never reverse a refunded order.
      if (order.payment_status === "refunded") {
        console.warn(
          "Paystack webhook: Successful charge received for refunded order",
          { reference },
        );

        return json({ received: true });
      }

      // Do not trust the webhook payload alone.
      // Independently verify the transaction with Paystack.
      const verifyResponse = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${secret}`,
            Accept: "application/json",
          },
        },
      );

      let verified: any;

      try {
        verified = await verifyResponse.json();
      } catch {
        console.error("Paystack webhook: Invalid verification response");

        return json({ received: false }, 502);
      }

      const transaction = verified?.data;

      if (
        !verifyResponse.ok ||
        verified?.status !== true ||
        !transaction
      ) {
        console.error("Paystack webhook: Transaction verification failed", {
          reference,
          message: verified?.message,
        });

        return json({ received: false }, 502);
      }

      // Verify the transaction reference.
      if (transaction.reference !== reference) {
        console.error("Paystack webhook: Reference mismatch", {
          reference,
          transactionReference: transaction.reference,
        });

        return json({ received: false }, 400);
      }

      // Verify the actual payment status.
      if (transaction.status !== "success") {
        console.warn("Paystack webhook: Transaction not successful", {
          reference,
          status: transaction.status,
        });

        // Do not mark the order failed based on this event.
        return json({ received: true });
      }

      // Verify the currency and amount.
      const expectedAmount = Math.round(Number(order.total) * 100);
      const actualAmount = Number(transaction.amount);

      if (
        transaction.currency !== "ZAR" ||
        !Number.isFinite(expectedAmount) ||
        !Number.isFinite(actualAmount) ||
        actualAmount !== expectedAmount
      ) {
        console.error("Paystack webhook: Amount or currency mismatch", {
          reference,
          expectedAmount,
          actualAmount,
          currency: transaction.currency,
        });

        return json({ received: false }, 400);
      }

      // Update the order.
      // Failed and cancelled orders may become paid if Paystack
      // independently confirms that payment eventually succeeded.
      // Refunded orders are explicitly protected.
      const paidAt = new Date().toISOString();

      const { data: updated, error: updateError } = await supabase
        .from("orders")
        .update({
          payment_status: "paid",
          paystack_reference: transaction.reference,
          paystack_access_code:
            transaction.access_code || order.paystack_access_code,
          paid_at: paidAt,
          payment_failure_reason: null,
        })
        .eq("id", order.id)
        .neq("payment_status", "paid")
        .neq("payment_status", "refunded")
        .select("id")
        .maybeSingle();

      if (updateError) {
        console.error("Paystack webhook: Could not update paid order", {
          reference,
          error: updateError.message,
        });

        return json({ received: false }, 500);
      }

      // Send confirmation only when this webhook actually changed
      // the order to paid. Duplicate webhooks won't send another email.
      if (updated) {
        try {
          await sendConfirmationEmail(supabase, order.id, {
            ...order,
            payment_status: "paid",
            paystack_reference: transaction.reference,
            paystack_access_code:
              transaction.access_code || order.paystack_access_code,
            paid_at: paidAt,
            payment_failure_reason: null,
          });
        } catch (emailError) {
          // Email problems must never undo a verified payment.
          console.error(
            "Paystack webhook: Confirmation email failed",
            emailError,
          );
        }
      }

      return json({ received: true });
    }

    // --------------------------------------------------
    // FAILED OR ABANDONED PAYMENT
    // --------------------------------------------------
    if (
      event.event === "charge.failed" ||
      eventData.status === "failed" ||
      eventData.status === "abandoned"
    ) {
      const status =
        eventData.status === "abandoned" ? "cancelled" : "failed";

      // Only update pending orders.
      // Never overwrite paid, refunded, failed or cancelled orders.
      const { error: updateError } = await supabase
        .from("orders")
        .update({
          payment_status: status,
          payment_failure_reason:
            eventData.gateway_response ||
            eventData.status ||
            event.event,
        })
        .eq("id", order.id)
        .eq("payment_status", "pending");

      if (updateError) {
        console.error("Paystack webhook: Failed to update unsuccessful order", {
          reference,
          error: updateError.message,
        });

        return json({ received: false }, 500);
      }

      return json({ received: true });
    }

    // --------------------------------------------------
    // REFUND OR CHARGE REVERSAL
    // --------------------------------------------------
    if (
      event.event === "refund.processed" ||
      event.event === "charge.reversed"
    ) {
      // Only mark an order refunded if it was previously paid.
      const { error: updateError } = await supabase
        .from("orders")
        .update({
          payment_status: "refunded",
          refunded_at: new Date().toISOString(),
        })
        .eq("id", order.id)
        .eq("payment_status", "paid");

      if (updateError) {
        console.error("Paystack webhook: Refund update failed", {
          reference,
          error: updateError.message,
        });

        return json({ received: false }, 500);
      }

      return json({ received: true });
    }

    // Unknown but valid events don't need processing.
    return json({ received: true });
  } catch (error) {
    console.error("paystack-webhook error", error);

    return json({ received: false }, 500);
  }
});

// --------------------------------------------------
// PAYSTACK SIGNATURE VALIDATION
// --------------------------------------------------
async function validSignature(
  body: string,
  signature: string,
  secret: string,
): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      {
        name: "HMAC",
        hash: "SHA-512",
      },
      false,
      ["sign"],
    );

    const digest = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(body),
    );

    const expected = Array.from(
      new Uint8Array(digest),
      (byte) => byte.toString(16).padStart(2, "0"),
    ).join("");

    const supplied = signature.trim().toLowerCase();

    if (
      expected.length !== supplied.length ||
      !/^[a-f0-9]{128}$/.test(supplied)
    ) {
      return false;
    }

    // Compare signatures without an early character mismatch return.
    let difference = 0;

    for (let index = 0; index < expected.length; index += 1) {
      difference |=
        expected.charCodeAt(index) ^ supplied.charCodeAt(index);
    }

    return difference === 0;
  } catch (error) {
    console.error("Paystack signature validation error", error);
    return false;
  }
}