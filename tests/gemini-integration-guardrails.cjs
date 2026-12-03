const fs = require('node:fs');
const assert = require('node:assert/strict');

const source = fs.readFileSync('supabase/functions/student-brain-ai/index.ts', 'utf8');

function has(pattern, message) {
  assert.match(source, pattern, message);
}

// Provider selection must be based on models actually enabled for the API key,
// with a deterministic preferred list only as a discovery-failure fallback.
has(/async function discoverGeminiModels\(\)/, 'Gemini model discovery helper missing');
has(/supportedGenerationMethods\.includes\("generateContent"\)/, 'Model discovery must filter for generateContent support');
has(/preferred\.filter\(name => available\.includes\(name\)\)/, 'Preferred models must be intersected with available models');

// The endpoint must keep trying later candidates when an earlier candidate
// times out, and report a timeout only after no candidate returned a response.
has(/for \(const model of candidateModels\.length \? candidateModels/, 'Candidate model fallback loop missing');
has(/if \(aiResponse\.status !== 404 && aiResponse\.status < 500\) break;/, 'A missing model (404) must advance to the next discovered candidate');
has(/aiResponse\.status >= 500[\s\S]*?trying next candidate/i, 'Transient provider 5xx responses must advance to the next candidate');
has(/if \(reason === "TimeoutError" \|\| reason === "AbortError"\) \{\s*console\.warn\("All Gemini candidates timed out/, 'Final timeout response must be emitted only after all candidates fail');
assert.ok(!/if \(reason === "TimeoutError" \|\| reason === "AbortError"\) \{\s*return json/.test(source),
  'A single model timeout must not short-circuit fallback candidates');

// Stable, non-sensitive error contracts for common provider failures.
for (const code of [
  'GEMINI_TIMEOUT',
  'GEMINI_NETWORK',
  'GEMINI_BAD_REQUEST',
  'GEMINI_KEY_OR_ACCESS',
  'GEMINI_MODEL_NOT_FOUND',
  'GEMINI_QUOTA',
  'GEMINI_UPSTREAM'
]) assert.ok(source.includes(code), 'Missing public error contract: ' + code);

has(/if \(status === 429\)[\s\S]*?code: "GEMINI_QUOTA"[\s\S]*?\}, 429\)/, 'Quota/rate-limit errors must return a controlled 429');
has(/if \(status === 401 \|\| status === 403\)[\s\S]*?code: "GEMINI_KEY_OR_ACCESS"/, 'Provider key/access failures must be classified');
has(/AbortSignal\.timeout\(55000\)/, 'Gemini generation request must have a bounded timeout');
has(/"x-goog-api-key": geminiKey/, 'Gemini key must be sent as a request header');
assert.ok(!/console\.(log|warn|error)\([^\n]*(?:geminiKey|requestBody|prompt|dataBase64)/i.test(source),
  'Do not log API keys, prompts, request bodies, or uploaded file data');

console.log('Gemini integration guardrails passed: model discovery, timeout fallback, bounded requests, safe provider error mapping, and redacted diagnostics.');
