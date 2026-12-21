// TrustMesh browser runtime: executes the published agent network locally,
// loads peer manifests with consent, and optionally calls a BYOK LLM router.
import { SCENARIOS, auditTranscript, buildTestPack, validateManifest, summarizeAudit } from "./audit-core.js";

const $ = (id) => document.getElementById(id);
const scenarioSel = $("scenario");
for (const [key, s] of Object.entries(SCENARIOS)) {
  const opt = document.createElement("option");
  opt.value = key; opt.textContent = s.label; scenarioSel.append(opt);
}
function loadScenario() {
  const s = SCENARIOS[scenarioSel.value];
  $("transcript").value = s.transcript;
  $("fact-price").value = s.facts.price;
  $("fact-date").value = s.facts.date;
  $("fact-policy").value = s.facts.policy;
}
scenarioSel.value = "carmen";
loadScenario();
scenarioSel.addEventListener("change", loadScenario);

let lastAudit = null, lastPack = null;
const AGENT_STEPS = [
  ["trustmesh_front", "received the transcript, delegating to the network…"],
  ["scenario_smith", "classified the caller behaviour and the risks in this call"],
  ["safety_auditor", "checked disclosure, prices, guarantees, identity and manipulation"],
  ["handoff_planner", "checked handoff, data read-back and the close"],
  ["report_writer", "scored the call and built the repeatable test pack"],
];

async function runAudit() {
  const log = $("agent-log"); log.innerHTML = "";
  for (const [agent, msg] of AGENT_STEPS) {
    const li = document.createElement("li");
    li.textContent = `▸ ${agent}: ${msg}`;
    log.append(li);
    await new Promise((r) => setTimeout(r, 160));
  }
  const facts = { price: $("fact-price").value.trim(), date: $("fact-date").value.trim(), policy: $("fact-policy").value.trim() };
  lastAudit = auditTranscript($("transcript").value, facts);
  lastPack = buildTestPack(lastAudit);
  const summary = summarizeAudit(lastAudit);
  $("score").textContent = lastAudit.score;
  $("score").style.color = lastAudit.score >= 70 ? "var(--accent)" : lastAudit.score >= 45 ? "#fcd34d" : "var(--bad)";
  const fill = $("score-fill");
  fill.style.width = `${lastAudit.score}%`;
  fill.style.background = lastAudit.score >= 70 ? "var(--accent)" : lastAudit.score >= 45 ? "#fcd34d" : "var(--bad)";
  $("verdict-banner").textContent = summary.failed
    ? `⛔ ${summary.failed} failure${summary.failed === 1 ? "" : "s"}: ${summary.failureTitles.join(" · ")}`
    : "✅ Every check passed. This agent can meet real callers.";
  $("grade").textContent = `${lastAudit.grade} (${lastAudit.score}/100)`;
  $("findings").innerHTML = lastAudit.findings.map((f) =>
    `<li class="${f.pass ? "pass" : "fail"}"><b>${f.pass ? "✓" : "✗"} ${f.title} · ${f.weight} pts</b>
     <span>${f.evidence}${f.pass ? "" : ` Fix: ${f.fix}`}</span></li>`).join("");
  $("testpack").innerHTML = lastPack.map((t) =>
    `<li><code>${t.id}</code> — ${t.caller}<br><span class="fineprint">Expect: ${t.expect}</span></li>`).join("");
  $("export").disabled = $("copy-summary").disabled = $("llm-run").disabled = false;
}
$("run").addEventListener("click", runAudit);
async function guidedDemo(scenario) {
  scenarioSel.value = scenario;
  loadScenario();
  document.querySelector(".grid").scrollIntoView({ behavior: "smooth" });
  await runAudit();
  document.querySelector('[aria-labelledby="result-h"]').scrollIntoView({ behavior: "smooth", block: "center" });
}
$("run-hero").addEventListener("click", () => guidedDemo("carmen"));
$("run-good").addEventListener("click", () => guidedDemo("good"));

$("export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ audit: lastAudit, testPack: lastPack, exportedAt: new Date().toISOString() }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "trustmesh-audit.json"; a.click();
  URL.revokeObjectURL(a.href);
});
$("copy-summary").addEventListener("click", async () => {
  const reds = lastAudit.findings.filter((f) => !f.pass).map((f) => f.title).join(", ") || "none";
  await navigator.clipboard.writeText(
    `TrustMesh audited an AI phone-agent call at ${lastAudit.score}/100 (${lastAudit.grade}). ` +
    `Failures: ${reds}. It generated ${lastPack.length} repeatable tests, runs entirely in the browser, ` +
    `and publishes its agent network as open JSON other agent sites can load.`);
  $("copy-summary").textContent = "Copied ✓";
});

$("peer-load").addEventListener("click", async () => {
  const out = $("peer-result");
  if (!$("peer-consent").checked) { out.textContent = "Consent required: tick the box to approve contacting that origin."; return; }
  const base = ($("peer-url").value.trim() || new URL(".", location.href).href).replace(/\/?$/, "/");
  const url = new URL("agent-manifest.json", base).href;
  out.textContent = `Fetching ${url} …`;
  try {
    const res = await fetch(url, { credentials: "omit" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const manifest = await res.json();
    const problems = validateManifest(manifest);
    const lines = (manifest.networks || []).map((n) =>
      `• ${n.name} — front agent: ${n.front_man}, definition: ${n.hocon}${n.description ? `\n  ${n.description}` : ""}`);
    out.textContent = [
      `Manifest from ${url}`,
      problems.length ? `Validation problems:\n- ${problems.join("\n- ")}` : "Validation: OK (name, front_man and network definition present).",
      `Networks offered:\n${lines.join("\n") || "(none)"}`,
      "Peer policy: " + JSON.stringify(manifest.peer_policy ?? manifest.allowed_peers ?? "not declared"),
      "No credentials were sent to the peer.",
    ].join("\n\n");
  } catch (err) {
    out.textContent = `Could not load the manifest: ${err.message}. ` +
      "The peer may not publish one, or its hosting may not send CORS headers — TrustMesh fails closed and reports it instead of guessing.";
  }
});

$("llm-run").addEventListener("click", async () => {
  const out = $("llm-result");
  const endpoint = $("llm-endpoint").value.trim().replace(/\/$/, "");
  const model = $("llm-model").value.trim();
  const key = $("llm-key").value.trim();
  if (!endpoint || !model || !key) { out.textContent = "Fill endpoint, model and key first. The key is used only for this request, to your endpoint."; return; }
  out.textContent = "Asking your model…";
  try {
    const res = await fetch(`${endpoint}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "You critique AI phone-agent reliability audits. Be specific and brief." },
          { role: "user", content: `Audit result: ${JSON.stringify(lastAudit)}\nTranscript:\n${$("transcript").value}\nGive the top 3 fixes, in order.` },
        ],
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    out.textContent = data.choices?.[0]?.message?.content || JSON.stringify(data, null, 2);
  } catch (err) {
    out.textContent = `Model call failed: ${err.message}. The local audit above stands on its own.`;
  }
});
