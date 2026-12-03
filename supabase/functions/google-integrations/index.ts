import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set(["https://arbaj-k.github.io", "https://one-7na.pages.dev"]);
const cors = (req: Request) => {
  const origin = req.headers.get("Origin") || "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://arbaj-k.github.io",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};
const reply = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("Origin") || "";
    if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response("Forbidden", { status: 403 });
    return new Response("ok", { headers: cors(req) });
  }
  if (req.method !== "POST") return reply(req, { error: "POST required" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) throw new Error("Supabase configuration is incomplete.");
    const bearer = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1] || "";
    if (!bearer) return reply(req, { error: "Sign in to One first." }, 401);
    const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await auth.auth.getUser(bearer);
    if (authError || !authData.user) return reply(req, { error: "Your One session expired. Sign in again." }, 401);

    const raw = await req.text();
    if (raw.length > 4000) return reply(req, { error: "Request too large." }, 413);
    const body = JSON.parse(raw || "{}");
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    if (body.action === "status") {
      const { data, error } = await admin.from("google_integrations")
        .select("provider,account_email,granted_scopes,connected_at").eq("user_id", authData.user.id);
      if (error) throw new Error("Could not load Google connection status.");
      return reply(req, { connections: data || [] });
    }
    if (body.action === "disconnect") {
      const provider = typeof body.provider === "string" ? body.provider : "";
      if (!["calendar", "gmail", "drive"].includes(provider)) return reply(req, { error: "Invalid Google provider." }, 400);
      const { error } = await admin.from("google_integrations").delete()
        .eq("user_id", authData.user.id).eq("provider", provider);
      if (error) throw new Error("Could not disconnect Google account.");
      return reply(req, { success: true, provider });
    }
    return reply(req, { error: "Unknown action." }, 400);
  } catch (error) {
    console.warn("Google integration request failed; diagnostic details redacted.");
    return reply(req, { error: error instanceof Error ? error.message : "Request failed." }, 400);
  }
});
