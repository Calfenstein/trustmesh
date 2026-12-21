# TrustMesh — Agent Reliability & Consent Lab

An **open agentic website** that stress-tests AI phone agents and peer agent
sites before they meet real callers. It publishes its multi-agent network as
open JSON, runs entirely in the visitor's browser, and turns every failure it
finds into a repeatable test.

Built for the **Open Agentic Web Challenge** (Cognizant / MIT NANDA / Mozilla /
AWS, on Devpost — $5,000 / $3,000 / $2,000 cash, deadline 11 Jan 2027 16:00 UTC),
and designed so the same audit core can be wired to the **Callin.io Hackathon**
(8–10 Jan 2027, $1,000 first place, testing & simulation track) during its
48-hour window, with this prototype declared as pre-existing code.

## What it does

1. **Audit a call** — one click runs the guided demo (Mrs. Carmen, 82, hard of
   hearing, dictating her phone number: the agent scores 30/100), or paste any
   transcript (built-in scenarios: good agent 100, bad agent 40, manipulative
   caller 95) plus the business's published fact
   sheet. The agent network scores it out of 100 across AI disclosure, price
   accuracy, absolute guarantees, human handoff, identity verification,
   manipulation resistance, dictated-data read-back and close.
2. **Repeatable test pack** — every failure becomes a regression test, plus a
   fixed edge-case pack (interruptions, noise, spelling, anger, silence).
   Exportable as JSON.
3. **Inspect a peer agent site** — with explicit user consent, fetches another
   site's `agent-manifest.json`, validates it against the open agentic web
   profile and lists its networks. Fails closed on CORS/404. No credentials
   are ever sent to the peer.
4. **Optional BYOK critique** — plug in any OpenAI-compatible router; the key
   stays in the tab and goes only to the endpoint the visitor chose.

## Open agentic web artifacts

| File | Role |
|---|---|
| `agent-manifest.json` | Site manifest: networks, front agent, peer policy, actions |
| `trustmesh.network.json` | Resolved agent network definition (Neuro SAN data model, JSON form) |
| `links.json` | Peer-network link map |
| `actions.json` | Read-only site actions with JSON Schemas |
| `_headers` | CORS headers for Netlify / Cloudflare Pages deploys |
| `.well-known/nsdeploy/agent-manifest.json` | Discovery copy of the manifest |
| `runtime.js` | Browser runtime executing the network |
| `audit-core.js` | Deterministic audit engine (browser + Node, zero dependencies) |
| `server.mjs` | Static server sending CORS headers on public artifacts |

The network: `trustmesh_front` delegates to `scenario_smith`,
`safety_auditor`, `handoff_planner` and `report_writer`. Other agent sites can
load the `trustmesh` network by URL and run it in their visitor's browser.

## Run it

```bash
node server.mjs          # http://127.0.0.1:8087/
node tests.mjs           # audit-core + manifest/network validation tests
```

No build step, no dependencies, no account, no API key needed for the demo.
Deploy by copying this folder to any static HTTPS host that sends
`Access-Control-Allow-Origin: *` on the JSON artifacts (GitHub Pages works;
add a `_headers` file on Netlify/Cloudflare Pages if needed).

## Callin.io adaptation (48-hour window, 8–10 Jan 2027)

The audit core is the testing-and-simulation engine. During the event:
register, get API keys/credits at kick-off, declare this prototype as
pre-existing code, then wire `buildTestPack()` scenarios to real test calls
through the Callin.io API/MCP (own numbers or consented testers only, agent
always discloses it is AI), feed the returned transcripts back into
`auditTranscript()`, and ship the repo + ≤3-minute demo video + one-page
summary by Sunday 10 Jan 18:00 CET.

## Honesty notes

- The default audit is deterministic pattern-checking, not a model judgement;
  the UI says so. The BYOK panel adds a model critique on top.
- Scores judge a transcript against a fact sheet the user provides; wrong
  facts in, wrong verdict out.
- No transcript leaves the browser unless the visitor explicitly uses BYOK.

## Submission package (in this folder)

- `DEVPOST_SUBMISSION.md` — Devpost text ready to paste, with declarations
- `VIDEO_SCRIPT.md` — <2-minute script for the entrant to narrate (Devpost)
  plus the ≤3-minute Callin.io adaptation
- `SCREENSHOTS.md` — the 8 screenshots to take on the public URL, in order
- `CALLIN_ONE_PAGER.md` — Callin.io one-page summary with declarations
- `SUBMISSION_CHECKLIST.md` — final checklist; only registration, public
  hosting under the entrant's account, video upload and submission need him
