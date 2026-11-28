const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const ts = require('typescript');

const file = path.resolve(__dirname, '../src/lib/progressMoments.ts');
const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const loaded = new Module(file);
loaded.filename = file;
loaded.paths = module.paths;
loaded._compile(compiled, file);
const { crossedDailyGoal, crossedMasteryMilestone } = loaded.exports;

const summary = (dailyDone, masteredWords, timeZone = 'Europe/Amsterdam', dailyGoal = 10) =>
  ({ dailyDone, masteredWords, timeZone, dailyGoal });
const before = (value, when) => ({ summary: value, capturedAt: Date.parse(when) });

assert.equal(crossedMasteryMilestone(before(summary(0, 24), '2026-01-01T12:00:00Z'), summary(0, 26)), 25);
assert.equal(crossedMasteryMilestone(before(summary(0, 25), '2026-01-01T12:00:00Z'), summary(0, 26)), null);
assert.equal(crossedMasteryMilestone(before(summary(0, 99), '2026-01-01T12:00:00Z'), summary(0, 100)), 100);
assert.equal(crossedMasteryMilestone(null, summary(0, 100)), null);

assert.equal(crossedDailyGoal(before(summary(9, 0), '2026-03-28T23:30:00Z'), summary(10, 0), Date.parse('2026-03-29T20:00:00Z')), true);
assert.equal(crossedDailyGoal(before(summary(9, 0), '2026-03-28T23:30:00Z'), summary(10, 0), Date.parse('2026-03-29T22:30:00Z')), false);
assert.equal(crossedDailyGoal(before(summary(9, 0), '2026-10-25T00:30:00Z'), summary(10, 0), Date.parse('2026-10-25T01:30:00Z')), true);
assert.equal(crossedDailyGoal(before(summary(10, 0), '2026-10-25T00:30:00Z'), summary(11, 0), Date.parse('2026-10-25T01:30:00Z')), false);
assert.equal(crossedDailyGoal(before(summary(9, 0), '2026-10-25T00:30:00Z'), summary(10, 0, 'Europe/London'), Date.parse('2026-10-25T01:30:00Z')), false);
assert.equal(crossedDailyGoal(null, summary(10, 0)), false);

console.log('Progress moments QA passed: milestone crossing, repeated goals, local midnight, and both Amsterdam DST changes.');
