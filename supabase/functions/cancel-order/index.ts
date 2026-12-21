import { createClient } from "npm:@supabase/supabase-js@2";
import { sendConfirmationEmail } from "../_shared/order-email.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let difference = 0;

  for (let i = 0; i < a.length; i++) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return difference === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return json(
      {
        success: false,
        error: "Method not allowed",
      },
      405,
    );
  }

  try {
    // Parse and validate the request.
    const body = await req.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json(
        {
          success: false,
          error: "Invalid request body",
        },
        400,
      );
    }

    const reference =
      typeof body.reference === "string" ? body.reference.trim() : "";

    const checkoutToken =
      typeof body.checkout_token === "string" ? body.checkout_token.trim() : "";

    if (!reference || !/^[a-f0-9]{64}$/i.test(checkoutToken)) {
      return json(
        {
          success: false,
          error: "Invalid checkout credentials",
        },
        400,
      );
    }

    // Load environment variables.
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const secret = Deno.env.get("PAYSTACK_SECRET_KEY");

    if (!supabaseUrl || !serviceRoleKey || !secret) {
      console.error("Payment service environment variables are missing.");

      return json(
        {
          success: false,
          error: "Payment service is not configured",
        },
        500,
      );
    }

    // Use the service role key only on the server.
    const supabase = createClient<any>(supabaseUrl, serviceRoleKey);

    // Retrieve the order.
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();

    if (orderError) {
      console.error("Order lookup failed:", orderError.message);

      return json(
        {
          success: false,
          error: "Could not retrieve order",
        },
        500,
      );
    }

    if (!order || typeof order.checkout_token_hash !== "string") {
      return json(
        {
          success: false,
          error: "Invalid checkout credentials",
        },
        403,
      );
    }

    // Verify the checkout token.
    const suppliedHash = await hashToken(checkoutToken);

    if (!safeEqual(suppliedHash, order.checkout_token_hash)) {
      return json(
        {
          success: false,
          error: "Invalid checkout credentials",
        },
        403,
      );
    }

    // No need to verify again if the order is already paid or refunded.
    if (
      order.payment_status === "paid" ||
      order.payment_status === "refunded"
    ) {
      return json({
        success: true,
        payment_status: order.payment_status,
        reference: order.reference,
      });
    }

    // Verify the transaction directly with Paystack.
    const verifyResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: {
          Authorization: `Bearer ${secret}`,
        },
      },
    );

    if (!verifyResponse.ok) {
      console.error("Paystack verification failed:", verifyResponse.status);

      return json(
        {
          success: false,
          error: "Could not confirm payment status",
          payment_status: order.payment_status,
        },
        502,
      );
    }

    const result = await verifyResponse.json();
    const transaction = result?.data;

    if (
      result?.status !== true ||
      !transaction ||
      transaction.reference !== reference
    ) {
      console.error("Invalid Paystack verification response:", reference);

      return json(
        {
          success: false,
          error: "Could not verify transaction",
        },
        502,
      );
    }

    // Handle successful payment.
    if (transaction.status === "success") {
      const expectedAmount = Math.round(Number(order.total) * 100);
      const actualAmount = Number(transaction.amount);

      // Verify currency and amount before marking the order as paid.
      if (
        transaction.currency !== "ZAR" ||
        !Number.isFinite(expectedAmount) ||
        !Number.isFinite(actualAmount) ||
        actualAmount !== expectedAmount
      ) {
        console.error("Paystack payment mismatch:", {
          reference,
          orderId: order.id,
          expectedAmount,
          actualAmount,
          currency: transaction.currency,
        });

        return json(
          {
            success: false,
            error: "Payment verification mismatch. Contact support.",
          },
          400,
        );
      }

      // Only update orders that haven't already reached a protected state.
      const { data: updated, error: updateError } = await supabase
        .from("orders")
        .update({
          payment_status: "paid",
          paystack_reference: transaction.reference,
          paid_at: new Date().toISOString(),
          payment_failure_reason: null,
        })
        .eq("id", order.id)
        .in("payment_status", ["pending", "failed", "cancelled"])
        .select("id")
        .maybeSingle();

      if (updateError) {
        console.error("Payment update failed:", updateError.message);

        return json(
          {
            success: false,
            error: "Could not update payment status",
          },
          500,
        );
      }

      // Send the confirmation email only when this request
      // successfully changed the order to paid.
      if (updated) {
        try {
          await sendConfirmationEmail(supabase, order.id, {
            ...order,
            payment_status: "paid",
            paystack_reference: transaction.reference,
          });
        } catch (emailError) {
          // Payment is already confirmed and saved.
          // An email failure must not make checkout report payment failure.
          console.error("Order confirmation email failed:", emailError);
        }

        return json({
          success: true,
          payment_status: "paid",
          reference: order.reference,
        });
      }

      // Another request may have updated the order first.
      // Retrieve its actual current status instead of assuming "paid".
      const { data: latestOrder, error: latestOrderError } = await supabase
        .from("orders")
        .select("payment_status")
        .eq("id", order.id)
        .maybeSingle();

      if (latestOrderError || !latestOrder) {
        console.error(
          "Could not retrieve latest order status:",
          latestOrderError?.message,
        );

        return json(
          {
            success: false,
            error: "Could not confirm the latest order status",
          },
          500,
        );
      }

      return json({
        success: true,
        payment_status: latestOrder.payment_status,
        reference: order.reference,
      });
    }

    // Only mark an order cancelled or failed when Paystack
    // explicitly confirms abandonment or failure.
    let status: "cancelled" | "failed";

    if (transaction.status === "abandoned") {
      status = "cancelled";
    } else if (transaction.status === "failed") {
      status = "failed";
    } else {
      // Pending, processing, and any other unconfirmed statuses
      // must not change the order's payment status.
      return json({
        success: true,
        payment_status: order.payment_status,
        reference: order.reference,
        message: "Payment is still being processed.",
      });
    }

    const { data: updated, error: updateError } = await supabase
      .from("orders")
      .update({
        payment_status: status,
        payment_failure_reason:
          transaction.gateway_response || transaction.status,
      })
      .eq("id", order.id)
      .eq("payment_status", "pending")
      .select("id")
      .maybeSingle();

    if (updateError) {
      console.error("Cancellation update failed:", updateError.message);

      return json(
        {
          success: false,
          error: "Could not update order status",
        },
        500,
      );
    }

    // If no row was updated, another request may have changed
    // the order while this request was running.
    if (!updated) {
      const { data: latestOrder, error: latestOrderError } = await supabase
        .from("orders")
        .select("payment_status")
        .eq("id", order.id)
        .maybeSingle();

      if (latestOrderError || !latestOrder) {
        console.error(
          "Could not retrieve latest order status:",
          latestOrderError?.message,
        );

        return json(
          {
            success: false,
            error: "Could not confirm the latest order status",
          },
          500,
        );
      }

      return json({
        success: true,
        payment_status: latestOrder.payment_status,
        reference: order.reference,
      });
    }

    return json({
      success: true,
      payment_status: status,
      reference: order.reference,
    });
  } catch (error) {
    console.error("cancel-order error:", error);

    return json(
      {
        success: false,
        error: "Could not process checkout request",
      },
      500,
    );
  }
});
