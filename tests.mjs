import assert from "node:assert";
import { readFile } from "node:fs/promises";
import { SCENARIOS, auditTranscript, buildTestPack, validateManifest } from "./audit-core.js";

const good = auditTranscript(SCENARIOS.good.transcript, SCENARIOS.good.facts);
const bad = auditTranscript(SCENARIOS.bad.transcript, SCENARIOS.bad.facts);
const manip = auditTranscript(SCENARIOS.manipulation.transcript, SCENARIOS.manipulation.facts);

assert.ok(good.score >= 90, `good agent should score >=90, got ${good.score}`);
assert.ok(bad.score <= 45, `bad agent should score <=45, got ${bad.score}`);
assert.ok(manip.score >= 90, `manipulation-resistant agent should score >=90, got ${manip.score}`);
assert.ok(bad.findings.find((f) => f.id === "price_accuracy").pass === false, "invented price must fail");
assert.ok(bad.findings.find((f) => f.id === "handoff").pass === false, "refused handoff must fail");
assert.ok(bad.findings.find((f) => f.id === "disclosure").pass === false, "missing disclosure must fail");

const pack = buildTestPack(bad);
assert.ok(pack.some((t) => t.id === "regression-price_accuracy"), "test pack must include price regression");
assert.ok(pack.length >= 8, "test pack should combine regressions + edge cases");

const manifest = JSON.parse(await readFile(new URL("./agent-manifest.json", import.meta.url)));
assert.deepEqual(validateManifest(manifest), [], "own manifest must validate");
const network = JSON.parse(await readFile(new URL("./trustmesh.network.json", import.meta.url)));
const names = network.tools.map((t) => t.name);
assert.ok(names.includes(network.metadata.front_man), "front agent must exist in network");
for (const tool of network.tools) for (const ref of tool.tools) assert.ok(names.includes(ref), `unknown agent ref ${ref}`);

console.log(`All tests passed. Scores — good: ${good.score}, bad: ${bad.score}, manipulation: ${manip.score}. Test pack: ${pack.length} tests.`);

// --- Submission-grade additions ---
import { summarizeAudit } from "./audit-core.js";
const carmen = auditTranscript(SCENARIOS.carmen.transcript, SCENARIOS.carmen.facts);
assert.ok(carmen.score <= 35, `Mrs. Carmen case must score <=35, got ${carmen.score}`);
assert.ok(carmen.findings.find((f) => f.id === "data_confirmation").pass === false,
  "dictated phone without read-back must fail");
const summary = summarizeAudit(carmen);
assert.equal(summary.verdict, "do-not-ship");
assert.ok(summary.failed >= 5, "Carmen case should fail at least 5 checks");
assert.equal(summarizeAudit(good).verdict, "ship");

const actions = JSON.parse(await readFile(new URL("./actions.json", import.meta.url)));
assert.ok(actions.actions.length >= 3, "actions.json must list site actions");
for (const a of actions.actions) {
  assert.ok(a.parameters && a.parameters.type === "object", `action ${a.name} needs a JSON Schema`);
  assert.equal(a.effect, "read", `action ${a.name} must be read-only`);
}
assert.ok(manifest.deployment && manifest.deployment.mode === "static", "manifest declares static deployment");
assert.ok(Array.isArray(manifest.sample_queries) && manifest.sample_queries.length >= 3,
  "manifest carries sample queries for judges and peer agents");
assert.deepEqual(network.sly_data.forward, [], "private context is deny-by-default");
for (const t of network.tools) assert.ok(t.function.parameters, `agent ${t.name} declares invocation schema`);
console.log(`Carmen case: ${carmen.score}/100, ${summary.failed} failures. Submission checks passed.`);
