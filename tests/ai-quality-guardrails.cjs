'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const aiPath = path.join(root, 'supabase/functions/student-brain-ai/index.ts');
const appPath = path.join(root, 'app.js');
const fixturePath = path.join(__dirname, 'ai-quality-evaluation.json');
for (const file of [aiPath, appPath, fixturePath]) assert.ok(fs.existsSync(file), 'Required AI quality evaluation file missing: ' + path.relative(root, file));

const ai = fs.readFileSync(aiPath, 'utf8');
const app = fs.readFileSync(appPath, 'utf8');
const fixtures = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

assert.equal(fixtures.version, 1, 'Evaluation fixture version must be explicit');
assert.ok(Array.isArray(fixtures.cases) && fixtures.cases.length >= 8, 'Evaluation set must contain at least eight scenarios');
const ids = new Set();
for (const item of fixtures.cases) {
  assert.ok(item.id && !ids.has(item.id), 'Each evaluation case needs a unique id');
  ids.add(item.id);
  assert.ok(typeof item.question === 'string' && item.question.length > 0, item.id + ': question required');
  assert.ok(typeof item.evidence === 'string' && item.evidence.length > 0, item.id + ': evidence required');
  assert.ok(Array.isArray(item.must) && item.must.length > 0, item.id + ': positive rubric required');
  assert.ok(Array.isArray(item.must_not) && item.must_not.length > 0, item.id + ': negative rubric required');
}

const requiredAIContracts = [
  ['document reading contract', 'DOCUMENT READING CONTRACT'],
  ['missing evidence behavior', 'If the answer is absent'],
  ['no implicit workspace actions', 'Never create a task, reminder, expense, note, or other workspace change'],
  ['page-aware citations', 'Never infer a page number'],
  ['retrieval-grounded source allowlist', 'allowedSources.includes(source)'],
  ['dynamic Gemini model discovery', 'discoverGeminiModels'],
  ['fallback candidate iteration', 'for (const model of candidateModels.length ? candidateModels']
];
for (const [label, token] of requiredAIContracts) assert.ok(ai.includes(token), 'AI backend contract missing: ' + label);

const requiredPrivacyContracts = [
  ['documents opt-out is authoritative', 'const allowDocumentContext=privacy.documents'],
  ['documents are removed from workspace context', 'selectedWorkspace.documents=[];selectedWorkspace.jsonDocuments=[];selectedWorkspace.structuredDocuments=[]'],
  ['privacy-aware citation filtering', 'const sourceAllowed=source=>']
];
for (const [label, token] of requiredPrivacyContracts) assert.ok(app.includes(token), 'AI privacy contract missing: ' + label);

assert.ok(!/AIza[0-9A-Za-z_-]{20,}/.test(fixturesText()), 'Evaluation fixtures must not contain API keys');
function fixturesText() { return fs.readFileSync(fixturePath, 'utf8'); }

console.log('Phase 7.3 AI quality evaluation guardrails passed.');
console.log('Validated ' + fixtures.cases.length + ' non-sensitive acceptance scenarios and AI evidence/privacy/fallback contracts.');
console.log('This is a deterministic contract check, not a live Gemini answer-quality or fallback test.');
