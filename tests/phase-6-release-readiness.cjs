const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const doc = fs.readFileSync(path.join(__dirname, '../docs/phase-6-release-readiness.md'), 'utf8');
const required = [
  ['release decision', /\*\*Current decision: NOT READY FOR PRODUCTION RELEASE\.\*\*/],
  ['final-head CI gate', /CI green on the final PR head/i],
  ['two-account isolation gate', /Two-account isolation/i],
  ['live Supabase gate', /Live Supabase verification/i],
  ['live Gemini gate', /Live Gemini verification/i],
  ['browser recovery gate', /Browser recovery/i],
  ['binary attachment backup caveat', /original binary document attachments/i],
  ['human approval gate', /Human release approval/i],
  ['no automatic deployment authorization', /does not authorize merge or deployment/i]
];
for (const [label, pattern] of required) {
  assert.match(doc, pattern, 'Release readiness document must retain: ' + label);
}
assert.doesNotMatch(doc, /\*\*Current decision: READY FOR PRODUCTION RELEASE\.\*\*/i,
  'Documentation must not declare production readiness without live acceptance');
console.log('Phase 6 release-readiness guardrails passed (' + required.length + ' mandatory gates).');
