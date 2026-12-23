import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set(["https://onebuddy.cv", "https://arbaj-k.github.io", "https://one-7na.pages.dev"]);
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
const decode64 = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));
const encode64 = (value: Uint8Array) => btoa(String.fromCharCode(...value));
async function decryptRefreshToken(ciphertext: string, ivText: string, keyText: string) {
  const raw = decode64(keyText);
  if (raw.length !== 32) throw new Error("Google token encryption key is invalid.");
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: decode64(ivText) }, key, decode64(ciphertext));
  return new TextDecoder().decode(plain);
}
async function googleAccessToken(connection: any) {
  const clientId = Deno.env.get("GOOGLE_CLIENT_ID");
  const clientSecret = Deno.env.get("GOOGLE_CLIENT_SECRET");
  const encryptionKey = Deno.env.get("GOOGLE_TOKEN_ENCRYPTION_KEY");
  if (!clientId || !clientSecret || !encryptionKey) throw new Error("Google Calendar server configuration is incomplete.");
  const refreshToken = await decryptRefreshToken(connection.refresh_token_ciphertext, connection.refresh_token_iv, encryptionKey);
  const form = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" });
  const response = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form });
  const result = await response.json();
  if (!response.ok || typeof result.access_token !== "string") throw new Error(result.error === "invalid_grant" ? "Google connection expired. Disconnect and reconnect Google Calendar." : "Could not refresh the Google Calendar connection.");
  return result.access_token as string;
}
function validEvent(event: any) {
  return event && typeof event.sourceId === "string" && event.sourceId.length > 0 && event.sourceId.length <= 200 &&
    ["task", "project", "document"].includes(event.sourceType) &&
    typeof event.summary === "string" && event.summary.trim().length > 0 && event.summary.length <= 500 &&
    event.start && event.end && (event.start.date || event.start.dateTime) && (event.end.date || event.end.dateTime);
}
async function googleRequest(accessToken: string, method: string, path: string, body?: unknown) {
  const response = await fetch("https://www.googleapis.com/calendar/v3" + path, {
    method,
    headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(response.status === 404 ? "Google Calendar event no longer exists." : "Google Calendar API request failed.");
    (error as any).status = response.status;
    throw error;
  }
  return payload;
}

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
    const bearer = (req.headers.get("Authorization") || "").match(/^Bearer\\s+(.+)$/i)?.[1] || "";
    if (!bearer) return reply(req, { error: "Sign in to One first." }, 401);
    const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await auth.auth.getUser(bearer);
    if (authError || !authData.user) return reply(req, { error: "Your One session expired. Sign in again." }, 401);

    const raw = await req.text();
    if (raw.length > 250000) return reply(req, { error: "Calendar sync request is too large." }, 413);
    const body = JSON.parse(raw || "{}");
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const userId = authData.user.id;
    if (body.action === "status") {
      const { data, error } = await admin.from("google_integrations")
        .select("provider,account_email,granted_scopes,connected_at").eq("user_id", userId);
      if (error) throw new Error("Could not load Google connection status.");
      return reply(req, { connections: data || [] });
    }
    if (body.action === "disconnect") {
      const provider = typeof body.provider === "string" ? body.provider : "";
      if (!["calendar", "gmail", "drive"].includes(provider)) return reply(req, { error: "Invalid Google provider." }, 400);
      const { error } = await admin.from("google_integrations").delete().eq("user_id", userId).eq("provider", provider);
      if (error) throw new Error("Could not disconnect Google account.");
      return reply(req, { success: true, provider });
    }
    if (body.action === "calendar-sync") {
      if (!Array.isArray(body.events) || body.events.length > 500 || !body.events.every(validEvent))
        return reply(req, { error: "Calendar sync contains an invalid event." }, 400);
      const { data: connection, error: connectionError } = await admin.from("google_integrations")
        .select("refresh_token_ciphertext,refresh_token_iv,granted_scopes").eq("user_id", userId).eq("provider", "calendar").maybeSingle();
      if (connectionError || !connection) return reply(req, { error: "Connect Google Calendar before syncing." }, 400);
      const scopes = Array.isArray(connection.granted_scopes) ? connection.granted_scopes : [];
      if (!scopes.includes("https://www.googleapis.com/auth/calendar.events")) return reply(req, { error: "Reconnect Google Calendar and approve event access." }, 400);
      const { data: allowed, error: limitError } = await admin.rpc("one_consume_rate_limit", { p_bucket_key: "google-calendar-sync:" + userId, p_limit: 12, p_window_seconds: 3600 });
      if (limitError) return reply(req, { error: "Calendar sync security check unavailable." }, 503);
      if (allowed !== true) return reply(req, { error: "Calendar sync limit reached. Try again later." }, 429);
      const accessToken = await googleAccessToken(connection);
      let created = 0, updated = 0;
      for (const item of body.events) {
        const { data: mapped, error: mapError } = await admin.from("google_calendar_event_map")
          .select("google_event_id").eq("user_id", userId).eq("source_id", item.sourceId).maybeSingle();
        if (mapError) throw new Error("Could not load the calendar sync map.");
        const resource = {
          summary: item.summary.trim(),
          description: typeof item.description === "string" ? item.description.slice(0, 4000) : "Created by One",
          start: item.start,
          end: item.end,
          visibility: "private",
          extendedProperties: { private: { oneSourceId: item.sourceId, oneSourceType: item.sourceType } },
        };
        let googleEvent: any;
        if (mapped?.google_event_id) {
          try {
            googleEvent = await googleRequest(accessToken, "PATCH", "/calendars/primary/events/" + encodeURIComponent(mapped.google_event_id), resource);
            updated++;
          } catch (error) {
            if ((error as any).status !== 404) throw error;
          }
        }
        if (!googleEvent) {
          googleEvent = await googleRequest(accessToken, "POST", "/calendars/primary/events", resource);
          created++;
        }
        const { error: saveError } = await admin.from("google_calendar_event_map").upsert({
          user_id: userId, source_id: item.sourceId, source_type: item.sourceType,
          google_event_id: googleEvent.id, source_updated_at: item.updatedAt || null, synced_at: new Date().toISOString(),
        }, { onConflict: "user_id,source_id" });
        if (saveError) throw new Error("Google Calendar event was saved but its sync record could not be updated.");
      }
      return reply(req, { success: true, created, updated, synced: body.events.length, direction: "one_to_google" });
    }
    return reply(req, { error: "Unknown action." }, 400);
  } catch (error) {
    console.warn("Google integration request failed; diagnostic details redacted.");
    return reply(req, { error: error instanceof Error ? error.message : "Request failed." }, 400);
  }
});
