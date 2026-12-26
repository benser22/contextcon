# Automatic review-to-memory cycle (prototype)

A single command starts a synthetic Git checkout, evaluates its baseline, launches a free reviewer, stores its returned lesson in a new local Meko datapack, starts a separate free coding session exposing only scoped MCP context search, and evaluates the returned module in the scratch checkout. It saves the result and patch locally. It never edits the source checkout or pushes to GitHub.

## Offline verification

```powershell
node docs/automatic-cycle/cycle.mjs --self-test
```

This verifies the historical 7/8 and 8/8 fixtures only, without Meko or model calls.

## Live Meko transport smoke (no inference)

```powershell
node docs/automatic-cycle/cycle.mjs --transport-test --container YOUR_LOCAL_MEKO_CONTAINER
```

This uses a literal test lesson and the historical 8/8 implementation. The Meko write, search, separate conversation and readback are real; no model was run. Never describe this as new agent-generated code. This can be shown as a live infrastructure demonstration in under a minute.

## Actual free-agent run

Confirm a currently available free model and start local Meko (unencrypted loopback port 7777). Install the repository dependencies with npm ci; set the executable to a verified OpenCode 1.3.3 binary. The model is explicitly pinned to opencode/deepseek-v4.1-flash-free; no provider fallback. The two OpenCode sessions use isolated local profiles, no credentials, no shell or file tools, and only the second exposes context_search. Timeouts and provider errors stop the workflow. Example:

```powershell
$env:CONTEXTCON_ALLOW_FREE = 'yes'
node docs/automatic-cycle/cycle.mjs --container YOUR_LOCAL_MEKO_CONTAINER --opencode PATH_TO_OPENCODE_EXE
```

Optional --repo PATH_TO_SYNTHETIC_GIT_CHECKOUT reads only report.mjs into a new scratch checkout. The evaluator is specific to the synthetic traffic-report contract, not a general-purpose repository reviewer. Review inputs are transmitted to the selected model; never pass private or client code. Meko token is held by the supervisor, not the child. The scoped local MCP endpoint avoids exposing credentials or other datapacks; no fixed query is injected into the coding agent.

The VM evaluator is not an OS sandbox. It checks pure report implementations without imports or external capabilities; review any unexpected output before further execution. Each run uses a new Meko datapack and separate native conversations, and stores private raw receipts outside the source checkout. A verified retrieval is not proof of causality or model reasoning. The actual live-agent run was not completed on the initial attempt: the free OpenCode provider returned HTTP 429. No paid model, retry, or fallback was used.

