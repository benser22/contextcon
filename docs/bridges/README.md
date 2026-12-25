# Auditable bridge source and fresh-run supervisor

The historical receipts and frozen outputs remain unchanged. These normalized bridge algorithms remove personal paths, concrete pipe names, account IDs and local Docker token acquisition. The new supervisor is a reproducible entry point for **fresh** synthetic runs. It does not replay model inference or authenticate historical receipts. No runtime credential is included.

## Offline quick check (no model, Docker or network)

From the repository root, with Node 22:

```sh
node docs/bridges/smoke.mjs
```

The smoke test creates two independent temporary workspaces and actually sends and acknowledges the 512-byte control and local ADR frames through the same client/supervisor used for live reading. No model call.

## Fresh runs

Run from the repository root. Use separate **new** workspace and private trace directories outside the source tree. The supervisor refuses to overwrite any existing directories. It creates only a baseline task, a read client with a newly generated local pipe address, and a scoped OpenCode configuration inside the agent workspace. It prints the exact task prompt when ready. Open a new OpenCode session in that workspace, select the same free model if available, verify that the shown permissions match the included example, and paste the printed prompt. The supervisor permits one context delivery; it reports a verified acknowledgement or fails closed. Do not give the agent the trace directory, binding, token or files from another condition. The bridge is not an OS sandbox, and client/provider permission enforcement may vary; supervise the run. Acknowledgement proves bytes reached the client, not that the model understood them.

```sh
node docs/bridges/run.mjs control NEW_WORK_DIR NEW_TRACE_DIR
node docs/bridges/run.mjs adr NEW_OTHER_WORK_DIR NEW_OTHER_TRACE_DIR
```

For the Meko condition, start your own local Meko container on port 7777 and create a fresh synthetic datapack. Store the exact bytes of [lesson.txt](../learn-01/lesson.txt) once, verify the write by reading it back and record its author, datapack and record ID. Inspect the actual CLI JSON shape to populate the private binding (see [binding.example.json](binding.example.json); paths are examples, adjust to the observed schema). Set `CONTEXTCON_CONTAINER` to the container name in the supervisor environment:

```sh
node docs/bridges/run.mjs meko NEW_WORK_DIR NEW_TRACE_DIR PRIVATE_BINDING_JSON
```

The bridge uses a read-only Meko CLI search and verifies the unique ID, author, datapack and exact text digest before it sends the frame. No fallback. For a fresh repair demonstration, write the exact [review.txt](../learn-01/review.txt) to the synthetic datapack once, verify and bind that record instead, then run the repair mode (it starts from the frozen first Meko submission):

```sh
node docs/bridges/run.mjs repair NEW_WORK_DIR NEW_TRACE_DIR PRIVATE_REVIEW_BINDING_JSON
```

## TRAFFIC-R1 multi-source run

Install dependencies from the repo root with `npm ci`. In a dedicated local Meko datapack, seed the two texts from [lesson.txt](../learn-01/lesson.txt) and [review.txt](../learn-01/review.txt), upload [TRAFFIC-R1.md](../traffic-r1/TRAFFIC-R1.md) as searchable knowledge (named contextcon-TRAFFIC-R1.md), and store [traffic-fixture.json](../traffic-r1/traffic-fixture.json) as an artifact with artifact_put. Confirm indexing and read-back hashes before running. Use your own local `MEKO_TOKEN` and `MEKO_DATAPACK_ID` in the supervisor environment only; do not put secrets in the agent session, command line, config or Git.

```sh
node docs/bridges/run.mjs traffic NEW_WORK_DIR NEW_TRACE_DIR
```

On one client query, the bridge creates a conversation and issues context_search + artifact_get via MCP against localhost. It confirms the exact two memories, knowledge text (allowing the known document heading) and linked artifact SHA-256, then verifies the client receipt. The raw received content and fresh trace stay in the private trace directory. They are application-observed receipts, not a native Meko trace export. The recorded historical results are separately replayable without Meko. A fresh run can produce different code or fail; do not substitute its outcome for a historical trial.

The supervisor's control, ADR, real Meko lesson, real Meko repair diagnosis, and real multi-source MCP read were smoke-tested on Windows with the Node 22 local lab; no model inference was requested for these smoke checks. The example permissions correspond to the manually supervised sessions, not a promise of OS isolation.
