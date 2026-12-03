import test from "node:test";
import assert from "node:assert/strict";
import worker from "../cloudflare/one-api-edge/src/index.js";

const env = {
  SUPABASE_URL: "https://project.supabase.co",
  SUPABASE_ANON_KEY: "public-test-key",
};

test("health endpoint is available without credentials", async () => {
  const response = await worker.fetch(new Request("https://edge.test/health"), env);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).service, "one-api-edge");
});

test("unknown paths are rejected", async () => {
  const response = await worker.fetch(new Request("https://edge.test/nope"), env);
  assert.equal(response.status, 404);
});

test("AI route requires a bearer token", async () => {
  const response = await worker.fetch(new Request("https://edge.test/v1/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "hello" }),
  }), env);
  assert.equal(response.status, 401);
});

test("browser origins outside the allowlist are rejected", async () => {
  const response = await worker.fetch(new Request("https://edge.test/v1/ai", {
    method: "POST",
    headers: {
      Origin: "https://attacker.example",
      Authorization: "Bearer fake",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message: "hello" }),
  }), env);
  assert.equal(response.status, 403);
});

test("OPTIONS rejects an untrusted browser origin", async () => {
  const response = await worker.fetch(new Request("https://edge.test/v1/ai", {
    method: "OPTIONS",
    headers: { Origin: "https://attacker.example" },
  }), env);
  assert.equal(response.status, 403);
});
