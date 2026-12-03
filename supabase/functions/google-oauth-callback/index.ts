import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const APP_URL = "https://arbaj-k.github.io/one/";
const CALLBACK = "https://tcthrfpkydcmenxwajfg.supabase.co/functions/v1/google-oauth-callback";
const redirect = (status: string, provider = "") =>
  Response.redirect(APP_URL + "?integration=google&status=" + encodeURIComponent(status) + (provider ? "&provider=" + encodeURIComponent(provider) : ""), 303);
const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unbase64 = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
const hash = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((v) => v.toString(16).padStart(2, "0")).join("");
};
async function encryptRefreshToken(token: string, keyText: string) {
  const raw = unbase64(keyText);
  if (raw.length !== 32) throw new Error("GOOGLE_TOKEN_ENCRYPTION_KEY must be base64 for exactly 32 random bytes.");
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(token));
  return { ciphertext: base64(new Uint8Array(cipher)), iv: base64(iv) };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "GET") return new Response("GET required", { status: 405 });
  const incoming = new URL(req.url);
  const code = incoming.searchParams.get("code") || "";
  const state = incoming.searchParams.get("state") || "";
  const googleError = incoming.searchParams.get("error");
  if (googleError) return redirect("cancelled");
  if (!/^[a-f0-9]{64}$/.test(state) || !code || code.length > 4096) return redirect("invalid");
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const clientId = Deno.env.get("GOOGLE_CLIENT_ID");
    const clientSecret = Deno.env.get("GOOGLE_CLIENT_SECRET");
    const encryptionKey = Deno.env.get("GOOGLE_TOKEN_ENCRYPTION_KEY");
    if (!url || !service || !clientId || !clientSecret || !encryptionKey) throw new Error("Google OAuth callback configuration is incomplete.");

    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const stateHash = await hash(state);
    const { data: stateRow, error: stateError } = await admin.from("google_oauth_states")
      .select("user_id,provider,scopes,expires_at").eq("state_hash", stateHash).maybeSingle();
    if (stateError || !stateRow || Date.parse(stateRow.expires_at) <= Date.now()) return redirect("expired");
    const { data: consumed, error: consumeError } = await admin.from("google_oauth_states").delete()
      .eq("state_hash", stateHash).select("state_hash").maybeSingle();
    if (consumeError) throw new Error("Could not consume OAuth state.");
    if (!consumed) return redirect("replayed", stateRow.provider);

    const form = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: CALLBACK,
      grant_type: "authorization_code",
    });
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) return redirect("token_error", stateRow.provider);
    const refreshToken = typeof tokenData.refresh_token === "string" ? tokenData.refresh_token : "";
    if (!refreshToken) return redirect("refresh_token_missing", stateRow.provider);

    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: "Bearer " + tokenData.access_token },
    });
    const profile = await profileResponse.json();
    if (!profileResponse.ok || typeof profile.email !== "string" || profile.email.length > 320) return redirect("profile_error", stateRow.provider);

    const encrypted = await encryptRefreshToken(refreshToken, encryptionKey);
    const { error: saveError } = await admin.from("google_integrations").upsert({
      user_id: stateRow.user_id,
      provider: stateRow.provider,
      account_email: profile.email,
      granted_scopes: Array.isArray(tokenData.scope) ? tokenData.scope : String(tokenData.scope || "").split(" ").filter(Boolean),
      refresh_token_ciphertext: encrypted.ciphertext,
      refresh_token_iv: encrypted.iv,
      token_key_version: 1,
      connected_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,provider" });
    if (saveError) throw new Error("Could not securely save the Google connection.");
    return redirect("connected", stateRow.provider);
  } catch (error) {
    console.warn("Google OAuth callback failed; diagnostic details redacted.");
    return redirect("callback_error");
  }
});
