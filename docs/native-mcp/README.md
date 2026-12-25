# Agent-chosen MCP retrieval (NATIVE-01)

Follow-up to TRAFFIC-R1, conducted in a new workspace and user-supervised OpenCode Desktop session with DeepSeek V4.1 Flash 1214 Free. Unlike the earlier fixed-query bridge, the agent saw two MCP tools and chose the query and artifact hash itself. A loopback capability-scoped MCP gateway forwarded calls to local Meko, limited access to the synthetic datapack, and did not expose the Meko token or local copies of the context to the agent. The gateway selected no search phrase; it used the returned knowledge reference to restrict artifact access and verified the retrieved bytes. The agent called context_search once, then artifact_get once, then edited report.mjs. The frozen first implementation passed **8/8** existing functional checks, including the nested-header regression. This is one additional workflow observation, not an ablation, a proof of superiority over ADR, or provider token savings.

The application recorded the actual tool name, arguments, response digest and byte count using Meko's native conversation_add_message and read the messages back with conversation_get. This is a native Meko **conversation record of observed tool calls**, not a native decision-trace export or model chain of thought. Only sanitized synthetic results, timestamps and exact relevant message fields are included. The offline verifier checks the recorded integrity and native readback consistency, not historical server authenticity.

From this directory:
`node verify.mjs` and `node check-report.mjs`.

## Fresh run
Install root dependencies. Seed a dedicated synthetic datapack as described in [TRAFFIC-R1 bridge instructions](../bridges/README.md). Set the local Meko token and datapack ID in the supervisor environment, not in agent settings. Run from the repository root:
```sh
node docs/native-mcp/gateway.mjs NEW_WORK_DIR NEW_PRIVATE_TRACE_DIR
```
The gateway generates an unpredictable loopback-only MCP endpoint and writes a project-scoped OpenCode 1.3.3 config with a blank report. It expires after 15 minutes. Open a new session in the printed workspace, choose the free model, verify tool permissions, and use [prompt.txt](prompt.txt). Approve only the two Meko read tools; terminate after the first implementation. No global settings change. The gateway also writes an application-authored conversation log for each observed call; never publish its private IDs or raw logs. The original task used manually supervised app-level permissions, not OS isolation. Smoke-tested first with a local MCP client (no model) and then with the actual OpenCode Desktop agent. Neither the original recorded results nor earlier trials were changed.
