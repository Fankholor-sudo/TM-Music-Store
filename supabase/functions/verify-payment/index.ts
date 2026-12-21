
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
    return json(
      {
        success: false,
        error: "Method not allowed",
      },
      405,
    );
  }

  try {
    // Validate request body.
    let body: { reference?: string };

    try {
      const parsed = await req.json();

      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return json(
          {
            success: false,
            error: "Invalid request body",
          },
          400,
        );
      }

      body = parsed as { reference?: string };
    } catch {
      return json(
        {
          success: false,
          error: "Invalid JSON request body",
        },
        400,
      );
    }

    const reference =
      typeof body.reference === "string" ? body.reference.trim() : "";

    if (!reference) {
      return json(
        {
          success: false,
          error: "Payment reference is required",
        },
        400,
      );
    }

    // Load environment variables.
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const secret = Deno.env.get("PAYSTACK_SECRET_KEY");

    if (!supabaseUrl || !serviceRoleKey || !secret) {
      console.error("verify-payment: Missing environment configuration");

      return json(
        {
          success: false,
          error: "Payment service is not configured",
        },
        500,
      );
    }

    const supabase = createClient<any>(supabaseUrl, serviceRoleKey);

    // Find the order associated with this reference.
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();

    if (orderError) {
      console.error("verify-payment: Order lookup failed", orderError);

      return json(
        {
          success: false,
          error: "Could not retrieve order",
        },
        500,
      );
    }

    if (!order) {
      return json(
        {
          success: false,
          error: "Order not found",
        },
        404,
      );
    }

    // Already paid: verification is idempotent.
    if (order.payment_status === "paid") {
      return json({
        success: true,
        order_id: order.id,
        reference: order.reference,
        payment_status: "paid",
      });
    }

    // Never change a refunded order back to paid.
    if (order.payment_status === "refunded") {
      return json(
        {
          success: false,
          error: "This order has already been refunded",
          payment_status: "refunded",
        },
        409,
      );
    }

    // Verify the transaction directly with Paystack.
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secret}`,
          Accept: "application/json",
        },
      },
    );

    let result: any;

    try {
      result = await response.json();
    } catch {
      console.error("verify-payment: Invalid Paystack response");

      return json(
        {
          success: false,
          error: "Invalid response from payment provider",
        },
        502,
      );
    }

    const transaction = result?.data;

    if (!response.ok || result?.status !== true || !transaction) {
      console.error("verify-payment: Paystack verification failed", {
        http_status: response.status,
        message: result?.message,
      });

      return json(
        {
          success: false,
          error: "Payment verification failed",
        },
        502,
      );
    }

    // Confirm that Paystack returned the expected transaction.
    if (transaction.reference !== reference) {
      console.error("verify-payment: Transaction reference mismatch");

      return json(
        {
          success: false,
          error: "Payment reference mismatch",
        },
        400,
      );
    }

    // Handle unsuccessful transactions carefully.
    // Only explicit failed or abandoned statuses can change the order.
    if (transaction.status !== "success") {
      let failureStatus: string | null = null;

      if (transaction.status === "abandoned") {
        failureStatus = "cancelled";
      } else if (transaction.status === "failed") {
        failureStatus = "failed";
      }

      if (failureStatus) {
        const { data: updated, error: updateError } = await supabase
          .from("orders")
          .update({
            payment_status: failureStatus,
            payment_failure_reason:
              transaction.gateway_response ||
              transaction.status ||
              "Payment was not completed",
          })
          .eq("id", order.id)
          .eq("payment_status", "pending")
          .select("id")
          .maybeSingle();

        if (updateError) {
          console.error(
            "verify-payment: Could not update unsuccessful payment",
            updateError,
          );

          return json(
            {
              success: false,
              error: "Could not update payment status",
            },
            500,
          );
        }

        // If another process changed the order, retrieve its actual status.
        if (!updated) {
          const { data: latestOrder, error: latestError } = await supabase
            .from("orders")
            .select("payment_status")
            .eq("id", order.id)
            .maybeSingle();

          if (latestError || !latestOrder) {
            return json(
              {
                success: false,
                error: "Could not retrieve latest order status",
              },
              500,
            );
          }

          return json(
            {
              success: false,
              error: "Payment was not completed",
              payment_status: latestOrder.payment_status,
              transaction_status: transaction.status,
            },
            402,
          );
        }

        return json(
          {
            success: false,
            error: "Payment was not completed",
            payment_status: failureStatus,
            transaction_status: transaction.status,
          },
          402,
        );
      }

      // Pending, processing and unknown statuses must not be
      // incorrectly marked as failed.
      return json(
        {
          success: false,
          error: "Payment is not yet confirmed",
          payment_status: order.payment_status,
          transaction_status: transaction.status,
        },
        202,
      );
    }

    // Validate currency and amount before marking the order as paid.
    const expectedAmount = Math.round(Number(order.total) * 100);
    const actualAmount = Number(transaction.amount);

    if (
      transaction.currency !== "ZAR" ||
      !Number.isFinite(expectedAmount) ||
      !Number.isFinite(actualAmount) ||
      actualAmount !== expectedAmount
    ) {
      console.error("verify-payment: Amount or currency mismatch", {
        reference,
        expectedAmount,
        actualAmount,
        currency: transaction.currency,
      });

      return json(
        {
          success: false,
          error: "Payment amount or currency mismatch",
        },
        400,
      );
    }

    // Mark the order as paid.
    // A refunded order is protected against late payment callbacks.
    const { data: updated, error: updateError } = await supabase
      .from("orders")
      .update({
        payment_status: "paid",
        paystack_reference: transaction.reference,
        paystack_access_code:
          transaction.access_code || order.paystack_access_code,
        paid_at: new Date().toISOString(),
        payment_failure_reason: null,
      })
      .eq("id", order.id)
      .neq("payment_status", "paid")
      .neq("payment_status", "refunded")
      .select("id")
      .maybeSingle();

    if (updateError) {
      console.error("verify-payment: Could not mark order as paid", updateError);

      return json(
        {
          success: false,
          error: "Could not update order payment status",
        },
        500,
      );
    }

    // Send the confirmation email only if this request changed the order.
    if (updated) {
      try {
        await sendConfirmationEmail(supabase, order.id, {
          ...order,
          payment_status: "paid",
          paystack_reference: transaction.reference,
          paystack_access_code:
            transaction.access_code || order.paystack_access_code,
          paid_at: new Date().toISOString(),
          payment_failure_reason: null,
        });
      } catch (emailError) {
        // A confirmed payment must remain successful even if email fails.
        console.error(
          "verify-payment: Confirmation email failed",
          emailError,
        );
      }

      return json({
        success: true,
        order_id: order.id,
        reference: order.reference,
        payment_status: "paid",
      });
    }

    // Another process may have updated the order before this request.
    const { data: latestOrder, error: latestError } = await supabase
      .from("orders")
      .select("payment_status")
      .eq("id", order.id)
      .maybeSingle();

    if (latestError || !latestOrder) {
      console.error(
        "verify-payment: Could not retrieve latest order status",
        latestError,
      );

      return json(
        {
          success: false,
          error: "Could not confirm latest order status",
        },
        500,
      );
    }

    if (latestOrder.payment_status === "paid") {
      return json({
        success: true,
        order_id: order.id,
        reference: order.reference,
        payment_status: "paid",
      });
    }

    return json(
      {
        success: false,
        error: "Order payment status could not be updated",
        payment_status: latestOrder.payment_status,
      },
      409,
    );
  } catch (error) {
    console.error("verify-payment error", error);

    return json(
      {
        success: false,
        error: "Could not verify payment",
      },
      500,
    );
  }
});
