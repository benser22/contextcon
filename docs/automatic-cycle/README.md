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

The VM evaluator is not an OS sandbox. It checks pure report implementations without imports or external capabilities; review any unexpected output before further execution. Each run uses a new Meko datapack and separate native conversations, and stores private raw receipts outside the source checkout. A verified retrieval is not proof of causality or model reasoning. The unattended CLI attempt was stopped after HTTP 429. The separate supervised desktop run below did finish. No paid model or automatic fallback was used.


## Human-triggered real-agent validation

The first automatic CLI attempt returned HTTP 429; the free OpenCode Desktop model accepted both manually submitted prompts. The supervisor creates the reviewer workspace, awaits the first lesson file, writes and retrieves its exact trimmed text in a fresh Meko datapack, creates the second workspace, exposes scoped MCP, observes the first successful retrieval, and evaluates the first changed source. No lesson is pasted into the second agent's prompt. Run:
  
    node docs/automatic-cycle/cycle.mjs --manual --container YOUR_LOCAL_MEKO_CONTAINER

Recorded result: 7/8 before, 8/8 after. The reviewer was given the failing test and header shape; this is not a blind diagnosis or a repair control without memory. The first search returned an empty memory list. The original second response body was not retained; a later real retrieval returned the exact lesson but a different complete-response digest. The replay verifies the fresh body separately and never substitutes it for the original. Future runs retain the raw scoped response before returning it. The coder's first query missed the exact lesson; its independently reformulated query recovered it. Native conversation readback included the observed response digest. File timestamps place the edit after retrieval; timestamps and application receipts are not independent proof of agent reasoning or historical authenticity. The source is preserved byte-for-byte; the original cycle's scratch checkout added one final newline. Both passed the original evaluator. This was a manually initiated agent workflow with automatic handoff, not a proven fully unattended model cycle. The fix is scoped to tested header representations, not arbitrary Node headers or statistically superior results.

Replay: node docs/automatic-cycle/replay.mjs

## Short live demo

    node docs/automatic-cycle/demo.mjs --container YOUR_LOCAL_MEKO_CONTAINER

Shows the actual recorded first and second agent queries, re-runs the original evaluator, then performs a **new actual Meko write and read** of the exact agent-generated lesson in a fresh isolated datapack with distinct reviewer/reader conversations. The replay does not create new model output. Omit --container for the offline replay. No changes to the source repository, no push, no paid model.


## Unattended Codex validation

After the OpenCode CLI HTTP 429 and a separate Codex attempt stopped by an MCP approval requirement, a fresh Codex CLI run with only the local scoped context_search tool explicitly approved completed both independent ephemeral sessions from one command. The reviewer received the failing test (not a blind review). The runner saved its newly generated lesson in Meko, verified readback, and the second agent selected a search and retrieved the exact lesson before emitting its first repair. Existing evaluator: 7/8 to 8/8. Original scoped MCP response bytes are included and replay checks both the digest and exact lesson text. No human prompt submission or per-call approval, no global settings changed, no paid API key. The account default model was authenticated through ChatGPT; no model fallback or cost-savings claim. Both failed attempts remain separate. The task is synthetic and the experiment does not establish that memory was necessary.

    node docs/automatic-cycle/replay.mjs --codex

Fresh run on a licensed or included ChatGPT-authenticated Codex CLI (confirm usage availability, no automatic paid fallback):

    $env:CONTEXTCON_ALLOW_FREE = 'yes'
    node docs/automatic-cycle/cycle.mjs --codex --container YOUR_LOCAL_MEKO_CONTAINER --codex-exe PATH_TO_CODEX_EXE

The local scoped MCP server exposes only context_search; the per-tool approval applies only to that ephemeral process. Provider usage is recorded per turn for this run, not compared to another condition.
