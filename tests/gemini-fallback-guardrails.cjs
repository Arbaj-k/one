const fs = require('node:fs');
const assert = require('node:assert/strict');

const source = fs.readFileSync('supabase/functions/student-brain-ai/index.ts', 'utf8');
const appSource = fs.readFileSync('app.js', 'utf8');
function has(pattern, message) { assert.match(source, pattern, message); }

// Only choose models that the configured API key reports as callable.
has(/async function discoverGeminiModels\(\)/, 'Gemini model discovery helper missing');
has(/supportedGenerationMethods\.includes\("generateContent"\)/, 'Model discovery must require generateContent support');
has(/preferred\.filter\(name => available\.includes\(name\)\)/, 'Preferred models must be checked against the live model catalogue');
has(/\.slice\(0, 3\)/, 'Candidate model list must be capped at three to respect the Edge Function wall-clock budget');
has(/AbortSignal\.timeout\(4000\)/, 'Model discovery must have a short bounded timeout');
has(/AbortSignal\.timeout\(12000\)/, 'Each generation attempt must be short enough to finish fallback before the edge deadline');
has(/const preferred = \["gemini-3\.1-flash-lite", "gemini-3\.5-flash-lite", "gemini-3\.8-flash"\]/, 'Recently successful model must be tried before quota-prone candidates');
has(/signal: AbortSignal\.timeout\(6000\)/, 'Hybrid retrieval must not consume the entire request deadline');
assert.match(appSource, /controller\.abort\(\),55000\)/, 'Browser timeout must leave enough time for bounded backend fallback');
assert.match(appSource, /networkError\?\.name===\'AbortError\'\)break/, 'Client timeout must not duplicate a still-running AI request');
 
// Hybrid retrieval source parsing must use real newlines and correctly escaped brackets.
assert.ok(source.includes(String.raw`.replace(/\/$/, "")`), 'PDF extractor URL must remove a trailing slash');
assert.ok(source.includes(String.raw`.join("\n")`), 'Document text blocks must be joined with real newlines');
assert.ok(source.includes(String.raw`content.split(/(?=\[File: )/)`), 'Page-labelled file blocks must split on their literal opening bracket');
assert.ok(source.includes(String.raw`block.match(/^\[([^\]]+)\]\n([\s\S]*)$/)`), 'Page-labelled file blocks must parse filename/page and text across newlines');
assert.ok(source.includes(String.raw`source.match(/ · Page (\d+)$/)`), 'Page metadata must be extracted from exact source labels');
assert.ok(!source.includes(String.raw`.join("\\n")`), 'Do not join document chunks with literal backslash-n text');
has(/strategy: "llamaindex-hybrid"/, 'Hybrid retrieval evidence must be attached to the model context');
has(/MONTHLY BUDGET QUESTIONS[\s\S]*?Do not ask whether they saved a budget note\/document/, 'Missing monthly-budget clarification behavior: ask the user for the amount directly instead of asking for a saved file.');
has(/allowedSources\.includes\(String\(item\.source \|\| ""\)\)/, 'Retrieved evidence must be restricted to the source allow-list');
has(/top_k: 8/, 'Hybrid retrieval must cap returned evidence');


// Fallback must continue after timeout and retry model-specific/transient errors.
has(/for \(let index = 0; index < modelsToTry\.length; index\+\+\)/, 'Bounded candidate loop missing');
has(/candidateResponse\.status === 404[\s\S]*?candidateResponse\.status === 429[\s\S]*?candidateResponse\.status >= 500/, '404, 429 and 5xx responses must be eligible for fallback');
has(/Gemini candidate transport failed; trying next candidate/, 'Transport failures must proceed to the next model');
assert.ok(!/if \(reason === "TimeoutError" \|\| reason === "AbortError"\)\s*\{\s*return json/.test(source),
  'A single model timeout must not return before trying fallback candidates');
has(/if \(!aiResponse && lastFailure\?\.kind === "transport"\)[\s\S]*?GEMINI_TIMEOUT/, 'Timeout should be returned only after the candidate loop is exhausted');
has(/if \(!aiResponse && lastFailure\?\.kind === "http"\) aiResponse = lastFailure\.response/, 'Last provider response must be preserved for accurate error mapping');

// Provider errors remain actionable and non-sensitive.
for (const code of ['GEMINI_TIMEOUT','GEMINI_NETWORK','GEMINI_BAD_REQUEST','GEMINI_KEY_OR_ACCESS','GEMINI_MODEL_NOT_FOUND','GEMINI_QUOTA','GEMINI_UPSTREAM']) {
  assert.ok(source.includes(code), 'Missing public error contract: ' + code);
}
has(/if \(status === 401 \|\| status === 403\)/, 'Invalid API key/access errors must not be retried as model fallbacks');
has(/if \(status === 429\)[\s\S]*?code: "GEMINI_QUOTA"/, 'Final quota error must be reported clearly');
has(/"x-goog-api-key": configuredGeminiKey/, 'Gemini API key must be sent as a request header');
 // Observability must expose latency and routing metadata without user content.
has(/attemptMs: Math\.round\(performance\.now\(\) - attemptStartedAt\)/, 'Per-model attempt latency must be recorded');
has(/totalMs: Math\.round\(performance\.now\(\) - requestStartedAt\)/, 'End-to-end Gemini latency must be recorded');
has(/outcome: "success"/, 'Successful model selection must be observable');
has(/attempts: modelsToTry\.indexOf\(usedModel\) \+ 1/, 'Fallback attempt count must be observable');
has(/Gemini request completed\./, 'Successful request completion log missing');

assert.ok(!/console\.(log|warn|error)\([^\n]*(?:geminiKey|requestBody|prompt|dataBase64)/i.test(source),
  'Never log API keys, prompts, request bodies or uploaded file data');

// Ask One read-only answers are cached locally per active workspace, with context
// fingerprinting and expiry. Mutating commands/action plans must never be cached.
assert.match(appSource,/const cacheable=mode!==\'action_plan\'&&!body\.inlineFile&&isAskOneReadOnlyQuestion\(question\)/,
  'Only read-only Ask One answers without inline uploads may be cached.');
assert.match(appSource,/one-ask-answer-cache-v1:\'+activeWorkspaceKey/,
  'Ask One answer cache must be partitioned by the active workspace/account key.');
assert.match(appSource,/expiresAt:Date\.now\(\)\+7\*24\*60\*60\*1000/,
  'Cached answers must expire after seven days.');
assert.match(appSource,/recentChatContext:\[\]/,
  'Repeated identical questions must remain cache hits after the chat history grows.');
assert.match(appSource,/const hit=answerCache\.find\(item=>item\.fingerprint===cacheFingerprint\)/,
  'Cache lookup must require an exact query and workspace-context fingerprint.');
assert.match(appSource,/const token=await getStudentBrainAIToken\(\)/,
  'AI token acquisition must happen after the local cache lookup so cache hits work offline.');
console.log('Gemini fallback guardrails passed: live model discovery, bounded attempts, timeout continuation, provider retries and safe diagnostics.');
