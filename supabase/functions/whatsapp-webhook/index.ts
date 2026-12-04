import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const encoder = new TextEncoder();
const MAX_BODY_BYTES = 1_048_576;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
async function verifyMetaSignature(rawBody: Uint8Array, header: string, appSecret: string): Promise<boolean> {
  const match = /^sha256=([a-f0-9]{64})$/i.exec(header);
  if (!match) return false;
  const signature = new Uint8Array(match[1].match(/.{2}/g)!.map((byte) => Number.parseInt(byte, 16)));
  const key = await crypto.subtle.importKey("raw", encoder.encode(appSecret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return await crypto.subtle.verify("HMAC", key, signature, rawBody);
}

Deno.serve(async (req: Request) => {
  if (req.method === "GET") {
    const verifyToken = Deno.env.get("WHATSAPP_WEBHOOK_VERIFY_TOKEN");
    if (!verifyToken) return new Response("Webhook is not configured", { status: 503 });
    const url = new URL(req.url);
    const mode = url.searchParams.get("hub.mode") || "";
    const suppliedToken = url.searchParams.get("hub.verify_token") || "";
    const challenge = url.searchParams.get("hub.challenge") || "";
    if (mode !== "subscribe" || !challenge || !constantTimeEqual(encoder.encode(suppliedToken), encoder.encode(verifyToken))) return new Response("Forbidden", { status: 403 });
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } });
  }
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });

  const appSecret = Deno.env.get("META_APP_SECRET");
  if (!appSecret) return json({ error: "Webhook is not configured" }, 503);
  const declaredLength = Number(req.headers.get("content-length") || "0");
  if (declaredLength > MAX_BODY_BYTES) return json({ error: "Payload too large" }, 413);
  const rawBody = new Uint8Array(await req.arrayBuffer());
  if (rawBody.byteLength > MAX_BODY_BYTES) return json({ error: "Payload too large" }, 413);

  try {
    if (!await verifyMetaSignature(rawBody, req.headers.get("x-hub-signature-256") || "", appSecret)) return json({ error: "Invalid webhook signature" }, 401);
  } catch {
    return json({ error: "Could not verify webhook signature" }, 401);
  }

  let payload: Record<string, unknown>;
  try { payload = JSON.parse(new TextDecoder().decode(rawBody)); }
  catch { return json({ error: "Invalid JSON payload" }, 400); }

  // Do not log or persist message bodies, sender identifiers, tokens, or other personal data.
  if (payload.object !== "whatsapp_business_account" || !Array.isArray(payload.entry)) return json({ received: true, ignored: true });
  return json({ received: true });
});
