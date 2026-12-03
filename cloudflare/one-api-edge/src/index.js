const ALLOWED_ORIGINS = new Set([
  "https://arbaj-k.github.io",
  "https://one-7na.pages.dev",
]);
const MAX_BODY_BYTES = 6 * 1024 * 1024;

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (ALLOWED_ORIGINS.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function json(request, payload, status = 200, extra = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders(request),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
}

function allowedOrigin(request) {
  const origin = request.headers.get("Origin");
  // Non-browser clients may omit Origin; authenticated routes still require a valid Supabase JWT.
  return !origin || ALLOWED_ORIGINS.has(origin);
}

async function readBoundedBody(request) {
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > MAX_BODY_BYTES) throw new Error("BODY_TOO_LARGE");
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error("BODY_TOO_LARGE");
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

async function authenticate(request, env, token) {
  const response = await fetch(new URL("/auth/v1/user", env.SUPABASE_URL), {
    method: "GET",
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return false;
  const user = await response.json().catch(() => null);
  return Boolean(user && typeof user.id === "string");
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request);
    if (request.method === "OPTIONS") {
      if (!allowedOrigin(request)) return new Response(null, { status: 403, headers: cors });
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return json(request, { ok: true, service: "one-api-edge", version: "1", upstream: "supabase" });
    }
    if (!allowedOrigin(request)) return json(request, { error: "Origin not allowed." }, 403);
    if (url.pathname !== "/v1/ai") return json(request, { error: "Route not found." }, 404);
    if (request.method !== "POST") return json(request, { error: "Use POST." }, 405);
    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
      return json(request, { error: "API edge is not configured." }, 503);
    }

    const authorization = request.headers.get("Authorization") || "";
    const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token || token.length > 8192) return json(request, { error: "An active One session is required." }, 401);

    try {
      const valid = await authenticate(request, env, token);
      if (!valid) return json(request, { error: "One session is invalid or expired." }, 401);

      let body;
      try {
        body = await readBoundedBody(request);
      } catch (error) {
        if (error?.message === "BODY_TOO_LARGE") {
          return json(request, { error: "Request exceeds the 6 MB processing limit." }, 413);
        }
        return json(request, { error: "Unable to read request body." }, 400);
      }
      if (!body) return json(request, { error: "Request body is required." }, 400);

      let parsed;
      try {
        parsed = JSON.parse(body);
      } catch {
        return json(request, { error: "Invalid JSON request body." }, 400);
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return json(request, { error: "Invalid request payload." }, 400);
      }

      const upstream = await fetch(new URL("/functions/v1/student-brain-ai", env.SUPABASE_URL), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          apikey: env.SUPABASE_ANON_KEY,
          "Content-Type": "application/json",
          "X-Client-Info": "one-api-edge/1",
        },
        body,
        signal: AbortSignal.timeout(60000),
      });

      const responseHeaders = {
        ...cors,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      };
      const contentType = upstream.headers.get("Content-Type");
      if (contentType) responseHeaders["Content-Type"] = contentType;
      return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
    } catch {
      // Do not expose upstream URLs, tokens, or provider error details in edge diagnostics.
      return json(request, { error: "One API is temporarily unavailable. Please retry." }, 502);
    }
  },
};
