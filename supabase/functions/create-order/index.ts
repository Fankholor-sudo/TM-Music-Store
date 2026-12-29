import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage",
};

interface ItemInput {
  product_id: string;
  quantity: number;
  image_url: string;
}

interface CreateOrderPayload {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  shipping_method: "pep_store" | "door_delivery";
  pep_store_location: string | null;
  delivery_address: string | null;
  delivery_city: string | null;
  delivery_postal_code: string | null;
  delivery_latitude: number | null;
  delivery_longitude: number | null;
  items: ItemInput[];
}

interface ProductRow {
  id: string;
  name: string;
  image_url: string;
  additional_images: string[] | null;
  price: number;
  availability: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });

function generateCheckoutToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));

  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function hashCheckoutToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function markOrderFailed(
  supabase: any,
  orderId: string,
  reason: string,
): Promise<void> {
  const { error } = await supabase
    .from("orders")
    .update({
      payment_status: "failed",
      payment_failure_reason: reason,
    })
    .eq("id", orderId)
    .eq("payment_status", "pending");

  if (error) {
    console.error("Could not mark order as failed:", error.message);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, 405);
  }

  let supabase: any = null;
  let createdOrderId: string | null = null;

  try {
    const payload = (await req.json()) as CreateOrderPayload;

    if (
      !payload.first_name?.trim() ||
      !payload.last_name?.trim() ||
      !payload.phone?.trim()
    ) {
      return json(
        { success: false, error: "Customer details are incomplete" },
        400,
      );
    }

    if (!/^\S+@\S+\.\S+$/.test(payload.email ?? "")) {
      return json(
        { success: false, error: "A valid email address is required" },
        400,
      );
    }

    if (
      !Array.isArray(payload.items) ||
      payload.items.length === 0 ||
      payload.items.length > 99
    ) {
      return json(
        { success: false, error: "The order must contain at least one item" },
        400,
      );
    }

    if (!["pep_store", "door_delivery"].includes(payload.shipping_method)) {
      return json({ success: false, error: "Invalid shipping method" }, 400);
    }

    if (
      payload.shipping_method === "pep_store" &&
      !payload.pep_store_location?.trim()
    ) {
      return json(
        { success: false, error: "A collection store is required" },
        400,
      );
    }

    if (
      payload.shipping_method === "door_delivery" &&
      (!payload.delivery_address?.trim() ||
        !payload.delivery_city?.trim() ||
        !payload.delivery_postal_code?.trim())
    ) {
      return json(
        { success: false, error: "The delivery address is incomplete" },
        400,
      );
    }

    for (const item of payload.items) {
      if (
        !item.product_id ||
        typeof item.image_url !== "string" ||
        !item.image_url.trim() ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 99
      ) {
        return json(
          { success: false, error: "Invalid product quantity or image" },
          400,
        );
      }
    }

    const paystackSecretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey || !paystackSecretKey) {
      return json(
        { success: false, error: "Payment service is not configured" },
        500,
      );
    }

    supabase = createClient<any>(supabaseUrl, serviceRoleKey);
    const ids = [...new Set(payload.items.map((item) => item.product_id))];

    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id, name, image_url, additional_images, price, availability")
      .in("id", ids);

    if (productsError || !products || products.length !== ids.length) {
      return json(
        { success: false, error: "One or more products are unavailable" },
        400,
      );
    }

    const productById = new Map(
      (products as ProductRow[]).map((product) => [product.id, product]),
    );

    const orderItems: {
      product_id: string;
      product_name: string;
      product_image: string;
      unit_price: number;
      quantity: number;
      line_total: number;
    }[] = [];

    for (const item of payload.items) {
      const product = productById.get(item.product_id);

      if (!product) {
        return json({ success: false, error: "Product not found" }, 400);
      }

      if (product.availability === "Out of Stock") {
        return json(
          { success: false, error: `${product.name} is out of stock` },
          400,
        );
      }

      const allowedImages = [
        product.image_url,
        ...(product.additional_images ?? []),
      ].filter((image): image is string => typeof image === "string");

      if (!allowedImages.includes(item.image_url)) {
        return json(
          {
            success: false,
            error: `Invalid image selected for ${product.name}`,
          },
          400,
        );
      }

      const unitPrice = Number(product.price);

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return json(
          { success: false, error: `Invalid price for ${product.name}` },
          400,
        );
      }

      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        product_image: item.image_url,
        unit_price: unitPrice,
        quantity: item.quantity,
        line_total: unitPrice * item.quantity,
      });
    }

    const subtotal = orderItems.reduce((sum, item) => sum + item.line_total, 0);
    const doorDeliveryCost = Number(Deno.env.get("DOOR_DELIVERY_COST"));
    const pepStoreCost = Number(Deno.env.get("PEP_STORE_COST"));

    if (!Number.isFinite(doorDeliveryCost) || !Number.isFinite(pepStoreCost) ||
      doorDeliveryCost < 0 || pepStoreCost < 0
    ) {
      throw new Error("Invalid shipping cost configuration");
    }

    const shippingCost = payload.shipping_method === "door_delivery" ? doorDeliveryCost : pepStoreCost;
    const total = subtotal + shippingCost;
    console.log({shippingCost})

    const checkoutToken = generateCheckoutToken();
    const checkoutTokenHash = await hashCheckoutToken(checkoutToken);

    const reference = `MH-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomUUID()
      .slice(0, 6)
      .toUpperCase()}`;

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        reference,
        checkout_token_hash: checkoutTokenHash,
        first_name: payload.first_name.trim(),
        last_name: payload.last_name.trim(),
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone.trim(),
        shipping_method: payload.shipping_method,
        pep_store_location:
          payload.shipping_method === "pep_store"
            ? payload.pep_store_location?.trim()
            : null,
        delivery_address:
          payload.shipping_method === "door_delivery"
            ? payload.delivery_address?.trim()
            : null,
        delivery_city:
          payload.shipping_method === "door_delivery"
            ? payload.delivery_city?.trim()
            : null,
        delivery_postal_code:
          payload.shipping_method === "door_delivery"
            ? payload.delivery_postal_code?.trim()
            : null,
        delivery_latitude: payload.delivery_latitude,
        delivery_longitude: payload.delivery_longitude,
        subtotal,
        shipping_cost: shippingCost,
        total,
        payment_status: "pending",
        order_status: "pending",
        items_json: orderItems,
      })
      .select("id, reference, total")
      .maybeSingle();

    if (orderError || !order) {
      console.error("Order creation failed:", orderError?.message);

      return json({ success: false, error: "Could not create the order" }, 500);
    }

    createdOrderId = order.id;

    const { error: itemsError } = await supabase.from("order_items").insert(
      orderItems.map((item) => ({
        ...item,
        order_id: order.id,
      })),
    );

    if (itemsError) {
      console.error("Order items insertion failed:", itemsError.message);

      await markOrderFailed(supabase, order.id, "Order items insertion failed");

      return json({ success: false, error: "Could not create the order" }, 500);
    }

    let payment: any;

    try {
      const paystackResponse = await fetch(
        "https://api.paystack.co/transaction/initialize",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${paystackSecretKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: payload.email.trim().toLowerCase(),
            amount: Math.round(total * 100),
            currency: "ZAR",
            reference,
            first_name: payload.first_name.trim(),
            last_name: payload.last_name.trim(),
            phone: payload.phone.trim(),
            metadata: {
              order_id: order.id,
            },
          }),
        },
      );

      const responseText = await paystackResponse.text();

      try {
        payment = JSON.parse(responseText);
      } catch {
        throw new Error("Invalid Paystack response");
      }

      if (
        !paystackResponse.ok ||
        payment?.status !== true ||
        !payment?.data?.access_code ||
        !payment?.data?.reference
      ) {
        throw new Error("Paystack initialization failed");
      }

      if (payment.data.reference !== reference) {
        throw new Error("Paystack reference mismatch");
      }
    } catch (error) {
      console.error("Paystack initialization error:", error);

      await markOrderFailed(
        supabase,
        order.id,
        "Payment initialization failed",
      );

      return json(
        {
          success: false,
          error: "Could not start payment. Please try again.",
        },
        502,
      );
    }

    const { error: paymentUpdateError } = await supabase
      .from("orders")
      .update({
        paystack_reference: payment.data.reference,
        paystack_access_code: payment.data.access_code,
        payment_initialized_at: new Date().toISOString(),
      })
      .eq("id", order.id)
      .eq("payment_status", "pending");

    if (paymentUpdateError) {
      console.error(
        "Could not save Paystack initialization details:",
        paymentUpdateError.message,
      );

      await markOrderFailed(
        supabase,
        order.id,
        "Could not save payment initialization details",
      );

      return json(
        {
          success: false,
          error: "Could not complete checkout. Please try again.",
        },
        500,
      );
    }

    return json({
      success: true,
      order_id: order.id,
      reference: payment.data.reference,
      access_code: payment.data.access_code,
      authorization_url: payment.data.authorization_url,
      checkout_token: checkoutToken,
      total,
    });
  } catch (error) {
    console.error("Create-order error:", error);

    if (supabase && createdOrderId) {
      await markOrderFailed(
        supabase,
        createdOrderId,
        "Unexpected checkout initialization error",
      );
    }

    return json({ success: false, error: "Could not start checkout" }, 500);
  }
});
