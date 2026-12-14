import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const WINDOW_MINUTES = 15;
const MAX_FAILED_ATTEMPTS = 5;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      return json({ success: false, error: "Service unavailable" }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip") ||
      "unknown";

    const payload = (await req.json()) as {
      email?: string;
      password?: string;
    };

    const email = (payload.email ?? "").trim().toLowerCase();
    const password = payload.password ?? "";

    if (!email || !password) {
      return json(
        { success: false, error: "Email and password are required" },
        400,
      );
    }

    const windowStart = new Date(
      Date.now() - WINDOW_MINUTES * 60_000,
    ).toISOString();

    const { count } = await admin
      .from("admin_login_attempts")
      .select("id", { count: "exact", head: true })
      .eq("ip_address", ip)
      .eq("success", false)
      .gte("created_at", windowStart);

    if ((count ?? 0) >= MAX_FAILED_ATTEMPTS) {
      return json(
        {
          success: false,
          error: `Too many failed attempts. Try again in ${WINDOW_MINUTES} minutes.`,
        },
        429,
      );
    }

    // Verify credentials using the anon key, never the service-role key.
    const anon = createClient(supabaseUrl, anonKey);

    const { data, error } = await anon.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.session) {
      await admin.from("admin_login_attempts").insert({
        ip_address: ip,
        email,
        success: false,
      });

      return json(
        { success: false, error: "Invalid email or password" },
        401,
      );
    }

    const role = data.user.app_metadata?.["role"];

    if (role !== "admin") {
      await anon.auth.signOut();

      await admin.from("admin_login_attempts").insert({
        ip_address: ip,
        email,
        success: false,
      });

      return json(
        { success: false, error: "This account does not have admin access" },
        403,
      );
    }

    await admin.from("admin_login_attempts").insert({
      ip_address: ip,
      email,
      success: true,
    });

    return json({
      success: true,
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at,
      user: {
        id: data.user.id,
        email: data.user.email,
        name: (data.user.user_metadata?.["full_name"] as string | undefined) ?? data.user.email,
      },
    });
  } catch {
    return json({ success: false, error: "Could not sign in" }, 500);
  }
});
