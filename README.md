# ContextCon · One Memory, Every Coding Agent

Challenge 01. Can a team change coding agents without restating an engineering decision? We used a synthetic task API to test how a rule about server-sent events (SSE) moved from design through implementation and review.

This repository contains the corrected TypeScript API, independent HTTP checks, an English/Spanish evidence replay, and an optional local Meko example. All addresses below are **local development endpoints**, not deployed links. No accounts or model calls are needed for the replay or tests.

[Open the hosted interactive demo](https://benser22.github.io/contextcon/) (recorded synthetic evidence; no live Meko connection).

## 1. View the recorded results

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

Expected for the corrected version: 15 local tests, 6 demo tests, 8 HTTP groups and 3 additional cases. Each extra case should print "ok":true. The simulated memory and mock HTTP MCP tests exercise contracts without calling Meko.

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

This is a separate transport check on a new synthetic record. It cannot authenticate the historical run. The original video replayed recorded results and checked the historical record live once. Your local fingerprint should differ from the video's.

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

## License

Copyright (c) 2026 Benjamín Serrano Friedlander. 22 Studios is the project brand.

The original project code and accompanying documentation use the [MIT License](LICENSE). Commercial reuse is permitted. Keep the copyright and permission notices in copies or substantial portions. The license does not cover separately distributed media or third-party components. See [Third-party notices](THIRD_PARTY_NOTICES.md) for the dependency inventory and Meko attribution.
