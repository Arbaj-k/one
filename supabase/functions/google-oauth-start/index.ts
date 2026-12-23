import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const APP_ORIGINS = new Set(["https://onebuddy.cv", "https://arbaj-k.github.io", "https://one-7na.pages.dev"]);
const CALLBACK = "https://tcthrfpkydcmenxwajfg.supabase.co/functions/v1/google-oauth-callback";
const SCOPES: Record<string, string[]> = {
  calendar: ["https://www.googleapis.com/auth/calendar.events"],
  gmail: ["https://www.googleapis.com/auth/gmail.readonly"],
  drive: ["https://www.googleapis.com/auth/drive.file"],
};
const cors = (req: Request) => {
  const origin = req.headers.get("Origin") || "";
  return {
    "Access-Control-Allow-Origin": APP_ORIGINS.has(origin) ? origin : "https://arbaj-k.github.io",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};
const reply = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json", "Cache-Control": "no-store" } });
const sha256 = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((v) => v.toString(16).padStart(2, "0")).join("");
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("Origin") || "";
    if (origin && !APP_ORIGINS.has(origin)) return new Response("Forbidden", { status: 403 });
    return new Response("ok", { headers: cors(req) });
  }
  if (req.method !== "POST") return reply(req, { error: "POST required" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const clientId = Deno.env.get("GOOGLE_CLIENT_ID");
    if (!url || !anon || !service || !clientId) throw new Error("Google integration server configuration is incomplete.");

    const origin = req.headers.get("Origin") || "";
    if (origin && !APP_ORIGINS.has(origin)) return reply(req, { error: "Origin not allowed." }, 403);
    const bearer = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1] || "";
    if (!bearer) return reply(req, { error: "Sign in to One before connecting Google." }, 401);
    const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await auth.auth.getUser(bearer);
    if (authError || !authData.user) return reply(req, { error: "Your One session expired. Sign in again." }, 401);

    const raw = await req.text();
    if (raw.length > 4000) return reply(req, { error: "Request too large." }, 413);
    const body = JSON.parse(raw || "{}");
    const provider = typeof body.provider === "string" ? body.provider : "";
    if (!Object.hasOwn(SCOPES, provider)) return reply(req, { error: "Choose Calendar, Gmail or Drive." }, 400);

    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const state = [...crypto.getRandomValues(new Uint8Array(32))].map((v) => v.toString(16).padStart(2, "0")).join("");
    await admin.from("google_oauth_states").delete().lt("expires_at", new Date().toISOString());
    const { error: insertError } = await admin.from("google_oauth_states").insert({
      state_hash: await sha256(state),
      user_id: authData.user.id,
      provider,
      scopes: ["openid", "email", "profile", ...SCOPES[provider]],
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    if (insertError) throw new Error("Could not start a secure Google connection. Apply the Google OAuth database migration first.");

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: CALLBACK,
      response_type: "code",
      scope: ["openid", "email", "profile", ...SCOPES[provider]].join(" "),
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      state,
    });
    return reply(req, { authorization_url: "https://accounts.google.com/o/oauth2/v2/auth?" + params.toString() });
  } catch (error) {
    console.warn("Google OAuth start failed; diagnostic details redacted.");
    return reply(req, { error: error instanceof Error ? error.message : "Could not start Google connection." }, 400);
  }
});
