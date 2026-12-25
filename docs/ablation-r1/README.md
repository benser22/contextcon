# ABLATION-R1: agent-selected retrieval with distractors

Two fresh local Meko datapacks contained byte-identical indexed documents (TRAFFIC-R1 and four topically adjacent but irrelevant documents) and the same 657-byte artifact. Only B contained the exact two prior memory texts. The same DeepSeek V4.1 Flash 1214 Free model in separate, manually supervised OpenCode Desktop workspaces received the same prompt and baseline code. The scoped MCP gateway exposed agent-chosen searches with a limit of three results per source and artifact retrieval by a hash discovered in knowledge. Both first implementations were frozen before scoring. A ran first, B second; one observation per condition, not randomized or OS isolated. The rule and test suite were frozen before the first agent session.

| Condition | Retrieved memories | Search calls | Artifact reads | Report checks |
|---|---:|---:|---:|---:|
| A, standard + distractors | 0 | 2 | 1 | 7/8 |
| B, same documents + two memories | 2 | 2 | 1 | 8/8 |

A's first search found only the archive distractor; its second located TRAFFIC-R1 and the referenced artifact. It failed the flat-header case. B found TRAFFIC-R1 on its first query, retrieved the same artifact, and retrieved the two memory texts; all eight cases passed. B's second search also returned irrelevant material. Both retrieved the exact artifact and wrote native Meko conversation messages for the observed calls before editing (application-authored receipts, not a native reasoning trace). The memory text explicitly mentions flat-header handling. This result is **consistent with** a useful contribution from memory under distracting knowledge, but it does not prove causality or superiority over an equivalently informed local file. The queries differed, and model variability and fixed order are limitations. No provider token savings or timing comparison was measured.

## Offline verification
From this directory: `node replay.mjs`. This verifies frozen source, retrieved content, native conversation readbacks, chronology and the exact recorded functional outcomes for both conditions. No Meko connection or model inference is required.

## Fresh run
Seed two fresh local datapacks with exactly the five provided Markdown documents and the artifact, verify indexing and artifact hash, and add lesson.txt plus review.txt only to B. The historical experiment used Meko's local CLI for datapack creation and knowledge uploads, native MCP for artifact and memory writes/readbacks, and the included gateway for agent-selected retrieval. Set MEKO_TOKEN and MEKO_DATAPACK_ID for the selected datapack in the supervisor environment only, then run `node docs/ablation-r1/gateway.mjs NEW_WORK_DIR NEW_PRIVATE_TRACE_DIR` from the repository root. Open a fresh OpenCode session on the printed folder, choose the same free model, apply the included prompt, and approve only the two MCP read tools plus editing report.mjs. Freeze both submissions before testing. Do not expose the private trace directory, credentials, or the other arm's implementation.
