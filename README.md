# ContextCon · One Memory, Every Coding Agent

Challenge 01. ContextCon lets coding agents share engineering decisions and review lessons through Meko instead of repeating them in every workspace.

**Review → Meko → fresh coding agent.** A reviewer diagnosed a known failing HTTP-reporting check; the supervisor saved the lesson in Meko, and a separate agent retrieved it with its own MCP query before repairing the code. The supervisor evaluated the frozen first submissions: **7/8 → 8/8**. In a separate one-command Codex CLI run, both sessions and the handoff completed without manual prompts; the original MCP response was captured and its exact hash verified. [AUTO-CYCLE evidence and replay](docs/automatic-cycle/README.md).

**Keep cross-repository decisions current.** When RETRY-01 changed, three isolated consumer repositories received the same task. The agent using a stale local ADR scored **4/9**. The agent using Meko retrieved both revisions of RETRY-01, chose the current one (revision 2), and scored **9/9** without a local ADR copy. The agent using a synchronized local ADR also scored **9/9**. [VERSION-R1 evidence and replay](docs/version-transfer/README.md).

[Open the hosted interactive demo](https://benser22.github.io/contextcon/) · [Watch the final submission video (4:45)](https://youtu.be/bglYS_vI_-o).

**What is demonstrated:** a shared retrieval interface for decisions, review diagnoses, indexed knowledge, and artifacts across independent workspaces. These are recorded synthetic workflow observations. The reviewer knew the failing case; there was no memory-free repair control. The synchronized ADR matched Meko, so neither experiment establishes general causal superiority or provider token savings. OpenCode CLI quota and an initial Codex MCP permission failure were recorded separately. Offline replays verify the recorded evidence, not model reasoning or the origin of historical sessions.

## Results at a glance

| Evidence | Recorded outcome |
|---|---|
| [AUTO-CYCLE](docs/automatic-cycle/README.md): supervised and unattended handoffs | 7/8 to 8/8 in each; exact original Codex MCP response captured |
| [VERSION-R1](docs/version-transfer/README.md): policy update across repositories | Stale ADR 4/9; Meko 9/9; synchronized ADR 9/9 |

### Supporting experiments

| Evidence | Recorded outcome |
|---|---|
| [MET-01](docs/met-01/README.md): same prompt, with/without a decision | 0/8 vs 8/8 HTTP groups; extra cases 2/3 vs 1/3 |
| [LEARN-01](docs/learn-01/README.md): no memory, local ADR, Meko | 7/8, 8/8, 7/8; separate targeted Meko repair 8/8 |
| [TRAFFIC-R1](docs/traffic-r1/README.md): fixed multi-source retrieval | 8/8 report checks |
| [NATIVE-01](docs/native-mcp/README.md): agent-chosen MCP retrieval | 2 memories, 1 indexed standard, verified 657-byte artifact, 8/8 report checks |
| [ABLATION-R1](docs/ablation-r1/README.md): equal knowledge + distractors, without/with memories | 7/8 vs 8/8; two searches and one artifact read each |

In NATIVE-01, Meko stored and indexed memories, a reporting standard and a content-addressed example artifact. A fresh OpenCode agent chose its own query and artifact reference through a scoped MCP gateway, then edited code. Observed tool calls were written and read back as Meko conversation messages.

## Reproduce the evidence

This repository contains the corrected TypeScript API, independent HTTP checks, an English/Spanish evidence replay, and an optional local Meko example. The hosted demo and unlisted video are accessible by link; the localhost endpoints below are local development endpoints. No accounts or model calls are needed for the replay or tests.

Quick recorded replay, no model calls, no Meko, no package installation:

    node docs/web-replay/serve.mjs

Open http://127.0.0.1:4186/ to see AUTO-CYCLE first, followed by VERSION-R1. The hosted demo is the same static replay. For a fresh local Meko verification use the separate historical demonstration below. For new agent-chosen runs, see [NATIVE-01 instructions](docs/native-mcp/README.md). Offline checks:

    node docs/automatic-cycle/replay.mjs --codex
    node docs/version-transfer/replay.mjs
    node docs/bridges/smoke.mjs
    node docs/learn-01/replay.mjs
    node docs/traffic-r1/verify-receipt.mjs
    node docs/traffic-r1/check-report.mjs
    node docs/native-mcp/verify.mjs
    node docs/native-mcp/check-report.mjs
    node docs/ablation-r1/replay.mjs
    node docs/automatic-cycle/replay.mjs

For a short live Meko transport and test replay, with the local container started:

    node docs/automatic-cycle/demo.mjs --container YOUR_LOCAL_MEKO_CONTAINER

## 1. View the original MET-01 recorded results

Use Node.js 22.16 or newer. From the repository root on Windows PowerShell or Linux, run:

    node demo/server.mjs

Open http://127.0.0.1:4185/ locally. Select Comparison, then Before SSE. Advance twice to see how the two completed streams affect the sample. The page starts in English. Select Español to switch. Stop with Ctrl+C.

No npm installation, Docker or internet is required for this step. The server serves four allowlisted assets. Live verification is off by default and reports unavailable. The replay reads the sanitized snapshot in demo/datos.json. It does not execute agents, contact the original datapack or reproduce model outputs on demand.

## 2. Build and test the corrected API

Use Node.js 22.16+ and npm. The first dependency install needs registry access or a populated npm cache. No global packages are required.

Windows PowerShell:

    npm.cmd ci --ignore-scripts --no-audit --no-fund
    npm.cmd test
    node --test demo/demo.test.mjs
    npm.cmd start

Linux:

    npm ci --ignore-scripts --no-audit --no-fund
    npm test
    node --test demo/demo.test.mjs
    npm start

The test command compiles TypeScript before running the suite. To build alone, run `npm run build` (use `npm.cmd` on Windows). The API binds to 127.0.0.1:3000. Keep it running in its own terminal.

In a second terminal at the same root, run the independent checks **before sending any other API requests**. Group 1 expects a fresh instance on port 3000. Restart that instance before repeating. The other groups use temporary HTTP servers with a deterministic clock. The three extra header cases run separately.

    node --test acceptance/check.mjs
    node acceptance/extra.mjs

Expected for the current corrected version: 16 local tests, 6 demo tests, 8 HTTP groups and 3 additional cases. Each extra case should print "ok":true. The simulated memory and mock HTTP MCP tests exercise contracts without calling Meko.

Try the task endpoint from either shell:

    node -e "fetch('http://127.0.0.1:3000/tasks',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':'demo-1'},body:JSON.stringify({title:'Check metrics'})}).then(async r=>console.log(r.status,await r.json()))"
    node -e "fetch('http://127.0.0.1:3000/metrics').then(r=>r.json()).then(console.log)"

The first POST returns 201. Repeating the same key and title returns 200 with the existing task. Reusing the key with a different title returns 409. GET /tasks lists tasks. The server keeps tasks and metrics in memory until shutdown. Stop with Ctrl+C.

## 3. Architecture and evidence

- Codex authored ADR-MET-01 v1 and saved the approved rule once to a local Meko datapack through the Model Context Protocol (MCP). The TypeScript adapter in src/meko.ts uses the MCP SDK. The API itself does not require Meko.
- Trae used Seed-2.1-Turbo in separate implementation chats with identical task prompts. The control received an empty array (`[]`). The treatment received the decision before editing. Neither prompt supplied the rule.
- GitHub Copilot independently reviewed anonymized changes. Terminal truncation made the first review inconclusive. A fresh review using GPT-6 Luna examined shorter production diffs and found defects in both submissions.
- Both readers used a read-only bridge to the Meko CLI, not native MCP integrations. The bridge performs a fixed search in the dedicated datapack, filters by author and expected record ID, and delivers the decision and its record ID as data; the control receives an empty array. The shared record is not embedded in the task prompt. Neither reader obtains the Meko token or a write operation. They acknowledged the same record. Acknowledgement proves delivery to the client, not how much the model saw. Codex integrated an approved correction after review.

The rule counts completed streams in traffic and HTTP errors but excludes their durations from ordinary latency. It uses the response type actually sent, counts cancellations separately and computes nearest-rank percentiles over the latest 100 eligible durations. Requests to /metrics do not count themselves.

| Recorded first submission | p95 before SSE | Final p95 | HTTP groups passed |
| --- | ---: | ---: | ---: |
| Control | 88 ms | 102,000 ms | 0/8 |
| With Meko | 100 ms | 100 ms | 8/8 |

The five ordinary requests took 10, 20, 20, 40 and 100 ms on a virtual clock. Completed streams lasted 60 and 120 seconds. Two connections then ended early. The control interpolated and included completed streams. Both submissions received the same durations. The difference concerns the sample and percentile definition, not faster network requests.

Each group combines checks. One defect can affect several groups. The eight groups cover the real entry point, ordinary responses, SSE, cancellations, effective content type, percentile rank, the rolling window and concurrency. Three exploratory cases outside the eight groups tested header handling. The reviewer also identified stale SSE classification after header removal. The corrected implementation passed 15/15 local tests, 8/8 HTTP groups and 3/3 extra cases. These scores belong to different stages.

| Stage (separate evidence) | Without memory | With memory / corrected |
| --- | ---: | ---: |
| Historical health task, first submissions | 2/4 checks | 4/4 checks |
| Metrics task, first submissions | 0/8 HTTP groups | 8/8 HTTP groups |
| Same first submissions, exploratory header cases | 2/3 cases | 1/3 cases |
| Corrected metrics implementation, after independent review | Not evaluated | 15/15 local tests; 8/8 HTTP groups; 3/3 extra cases |

A separate /health task scored 2/4 versus 4/4. Only the memory variant returned the required boolean and an exact synthetic label absent from the prompt. This is historical evidence. The corrected task API does not implement /health.

The snapshot stores each series row as requests, counted errors, cancellations, eligible samples, p50 and p95 (ms). The replay rounds to two decimals. The original agent workspaces, recordings of private chats, raw receipts and the private health label are excluded. The MET-01 decision is available for inspection after the experiment. One pair per task, separate chats and folders on the same PC, no OS isolation. Both implementation sessions ran extra tests. We did not measure Trae tokens or rework. These observations cannot establish a general causal effect.

### Recheck the first submissions without models

The control passed **2/3** extra cases and the Meko version passed **1/3**. Both mishandled a flat header array. Only the Meko version also dropped a valid latency sample after the server removed the SSE header. These exploratory checks do not change the original eight-group score.

Inspect the [MET-01 evidence](docs/met-01/README.md), including the complete synthetic ADR, common prompt, read path, frozen submission diffs and recorded measurements. After installing dependencies as above, stop the API on port 3000 and run this from the root with Git available:

    node docs/met-01/replay.mjs

This checks the submitted files and reruns HTTP tests against them. It cannot replay model reasoning or independently verify historical Meko access. The control received no decision. We did not compare Meko with an agent reading the same ADR from a file, so these results do not show an advantage over a traditional ADR.

## 4. Optional fresh Meko verification

This is a separate transport check on a new synthetic record. It cannot authenticate the historical run. An earlier recording checked the historical record live once. The updated video replays recorded evidence, not an active agent or memory lookup.

Prerequisites: build the project above, use a local Docker engine with Linux containers and Docker Compose v2, and keep the official Meko port 7777 free. Stop or skip this example if another Meko instance is using that port; do not point the helper at an existing installation. Check `docker context show` and confirm your engine is local. Use a fresh environment where the Compose project contextcon-replay-v3 is unused. The optional Dockerfile pins the Ubuntu base image by digest and downloads Ubuntu packages and the vendor installer. Review it first. It requires internet, uses a persistent local volume and does not pin the vendor installer or package versions. Skip this section to avoid downloads or writes.

    docker compose -p contextcon-replay-v3 -f local/compose.yaml up -d --build
    docker compose -p contextcon-replay-v3 -f local/compose.yaml exec -T meko meko status

Wait for the local context engine and MCP service to be ready. If any account, billing or subscription step appears, stop. No cloud credentials are required by these instructions.

Only if you intend to create a fresh datapack and add one synthetic decision, run this **once**:

    node local/prepare.mjs --create-new

The helper selects a new random datapack name, obtains the local token in memory, and provides MEKO_URL (http://127.0.0.1:7777/mcp), MEKO_TOKEN, MEKO_AGENT_ID and MEKO_DATAPACK_ID to the adapter for this process only. It does not accept an existing target datapack. The helper verifies the new datapack is empty, attempts one write, then obtains the receipt ID from an exact read-only match. It never retries an uncertain write. The ignored .local directory holds the write guard and receipt identifiers. Never share it or remove the guard to retry. If setup fails, inspect local state before attempting any further write. Never use a real dataset. The low-level memory CLI can print raw records and identifiers. Do not record its output.

Verified on 2026-12-25 with Meko 1.20261215.0 in a fresh Ubuntu 24.04 Linux container on Docker Desktop, Node.js 22.16.0 on Windows, one exact synthetic record and a successful HTTP 200 live verification. The original alternate host port was rejected by Meko host validation; this procedure uses its official local port. This is a fresh transport test, not a new agent comparison.

Stop the offline demo if it is running, then run:

    node demo/server.mjs --live

Open the local demo on port 4185 and choose Verify live. Only this action asks the backend for a fixed read-only CLI search. The server requires an exact datapack, author, ID and full text match before returning two abbreviated SHA-256 fingerprints. It never returns the record or identifiers. A mismatch or unavailable service is not a successful check. If indexing is still in progress, repeat only the read. The local endpoint is not a security boundary against other processes on your computer.

Stop the demo with Ctrl+C. To stop only this optional lab and keep its volume:

    docker compose -p contextcon-replay-v3 -f local/compose.yaml stop

## 5. Designing a new agent comparison

Use a new approved synthetic rule and a fresh dedicated datapack. Freeze acceptance criteria first. Give agents identical clean starting copies and prompts with no answers, historical results or evaluator files. Do not give them this finished tree as their starting context. Keep the evaluator and credentials outside their reach. Record delivery before edits, freeze first submissions, run the independent checks and separate later fixes. A new trial produces its own evidence. The replay and the optional transport check do not perform those steps.

## 6. LEARN-01: learning from review

A separate exploratory experiment compared three first submissions by OpenCode / DeepSeek V4.1 Flash 1214 Free on a new HTTP response classification task:

| First submission | Independent HTTP groups |
|---|---:|
| No memory | 7/8 |
| Local ADR | 8/8 |
| Meko | 7/8 |

Meko and the local ADR delivered byte-identical lesson text. Meko did not improve the first code submission. A subsequent targeted repair retrieved a new diagnosis from Meko in a new session and reached **8/8**, with the three initial submissions unchanged. This demonstrates a review-and-repair workflow, not causal superiority over local ADR. One session per arm, manually supervised separate folders, fixed order.

[LEARN-01 evidence and exact evaluation replay](docs/learn-01/README.md). From that directory run node replay.mjs with Node 22; no live model or Meko service is required to recalculate recorded scores.

## 7. TRAFFIC-R1 — unified context and artifacts

A fresh agent workspace used one read command which triggered real Meko MCP context_search and artifact_get. Two memories, one indexed standard, and a 657-byte artifact were verified and delivered before editing. The offline reporting implementation passed all eight functional checks on the sample and additional inputs. See [TRAFFIC-R1 evidence](docs/traffic-r1/README.md), [recorded context receipts](docs/traffic-r1/trace.json), and [bridge supervisor, scoped configuration and fresh-run instructions](docs/bridges/README.md). This is a workflow demonstration, not a measured comparison against an equivalently informed ADR workflow. A separate Node runtime regression test covers nested header pairs, without altering earlier recorded results.

## 8. Agent-chosen MCP retrieval

[NATIVE-01](docs/native-mcp/README.md) replaces the fixed search phrase with a scoped MCP tool interface. The agent chose its own query and retrieved the referenced artifact, then passed 8/8 existing report checks. The two observed tool calls were also stored and read back as native Meko conversation messages. These are application-authored records of actual calls, not a native reasoning trace, and do not establish comparative superiority.

## 9. ABLATION-R1: testing memory in a noisier datapack

Four irrelevant knowledge documents were added to each of two fresh datapacks. Both shared the same standard and artifact; only the second contained two earlier memories. The control found the standard on its second search and scored 7/8 (flat headers failed); the memory condition found it on its first and scored 8/8. Both made two searches and one artifact read. This is one paired exploratory observation consistent with a useful memory contribution; no causal or general performance claim. [Evidence and replay](docs/ablation-r1/README.md).

## License

Copyright (c) 2026 Benjamín Serrano Friedlander. 22 Studios is the project brand.

The original project code and accompanying documentation use the [MIT License](LICENSE). Commercial reuse is permitted. Keep the copyright and permission notices in copies or substantial portions. The license does not cover separately distributed media or third-party components. See [Third-party notices](THIRD_PARTY_NOTICES.md) for the dependency inventory and Meko attribution.
