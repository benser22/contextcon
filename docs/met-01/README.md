# MET-01: inspect the first submissions

This packet lets you test the code that produced the comparison. It does not regenerate the agents' answers. All HTTP inputs are synthetic. The source diffs include intentionally incorrect code. Do not apply them to the current API.

## Run the check

Use Git and Node.js 22.16.0 (the recorded version). From the repository root, install the locked dependencies once with `npm ci --ignore-scripts --no-audit --no-fund` or `npm.cmd ci --ignore-scripts --no-audit --no-fund` on Windows. Stop any local task API on port 3000. Then run:

    node docs/met-01/replay.mjs

The runner creates a temporary directory per submission under the repository, checks both input hashes, applies the archived diff there and checks both output hashes before compiling. It runs the submission's own tests, starts its compiled HTTP entry point on loopback, runs the eight acceptance groups, and compares nine snapshots and three additional cases to [recorded.json](recorded.json). It prints both sequences and exits successfully only on agreement. The control's eight assertion failures and both submissions' extra failures are expected. A missing group, a timeout, a changed score or a mismatched snapshot is an error.

After installing dependencies, the check needs no network beyond loopback, no model, no credentials and no Meko service. Run only in a trusted checkout. Use [SHA256SUMS.txt](SHA256SUMS.txt) to check these files from this directory, for example with `sha256sum -c SHA256SUMS.txt` on Linux. The manifest excludes itself.

## What changed

| First delivery | Own tests | Original HTTP groups | Extra header cases | Eligible samples at end | p95 before / after SSE |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Control](control.diff), empty list | 10/10 | 0/8 | 2/3 | 7 | 88 / 102,000 ms |
| [Treatment](treatment.diff), Meko | 14/14 | 8/8 | 1/3 | 5 | 100 / 100 ms |

Both implementations received the same virtual durations over real HTTP. The control interpolated and included both completed streams. The treatment used nearest rank and excluded streams. The p95 difference reflects which requests counted and how the percentile was computed. No requests ran faster because of Meko. The table rounds p95 to two decimals. The JSON retains the original floating-point values.

Each original group stops at its first failed assertion. A single defect can affect several groups. The submissions wrote different tests, so their own test counts are not comparable measures of quality.

| Exploratory case | Expected samples | Control | Treatment |
| --- | ---: | ---: | ---: |
| Remove the SSE header before sending | 1 | 1 (pass) | 0 (fail) |
| Send SSE headers as a flat array | 0 | 1 (fail) | 1 (fail) |
| Replace SSE with plain text | 1 | 1 (pass) | 1 (pass) |

These three cases were outside the frozen scoring rubric. They ran before the review verdict. The reviewer independently identified the treatment's stale header state. Both implementations missed the flat array. The integrated fix passed all three later. See [the current checks](../../acceptance/extra.mjs).

## Inputs and provenance

- [ADR-MET-01 v1](ADR-MET-01.txt) is the complete Spanish synthetic decision stored in memory, byte for byte. It matches the approved decision block and the single recorded ADD. Its SHA-256 starts with `6fd7f0d932abc848`. Private planning annexes were never part of that stored text.
- [Common prompt](prompt.txt) is the original Spanish prompt file, including its trailing CRLF. Both texts are unredacted. The prompt matches the approved protocol and the run report records the same prompt in both chats. The file cannot prove the exact keystrokes, clipboard whitespace or provider context.
- The [starting API](before/api.ts.txt) and [starting tests](before/api.test.ts.txt) came from an earlier preserved starter copy. Both match the MET-01 initial SHA-256 inventory. They were not inferred from the final code. The two diffs are byte copies of the archived first review inputs, renamed from South (control) and North (treatment). Each contains the production and test changes. Applying each reproduces both frozen source hashes. The initial inventory and both 13-file final inventories show no other changed inputs. There is one initial inventory, using the control paths. The run report also records a pre-edit comparison of the treatment copy.
- [Bridge and delivery](bridge.md) explains the two read paths. No raw receipts, account identifiers, personal paths, transcripts or connection material are included.
- [Recorded outcomes](recorded.json) extracts test counts, group verdicts, observed extra responses and all nine measurements from the evaluator outputs. The before and after hashes match the preserved source inventories. [Series driver](series.mjs) keeps the archived HTTP fixture and replaces only the private module selection with a local import. The group and extra test bodies match the public harness after removing the unused reference branch and adapting imports. The series and extra drivers have no independent pre-run hash in the frozen evaluator inventory.
- The check targets repository revision `ffea7d0` plus this packet. It uses the public support files, locked package versions and local compiler. The public MCP adapter has stricter loopback path validation than the historical one. It runs only against the local mock here. The public package metadata adds the MIT declaration. The runner invokes the compiled server directly instead of the npm wrapper. It does not recreate the original desktop or authenticated sessions.

## What this comparison cannot answer

Trae used Seed-2.1-Turbo in separate chats and folders on one PC, without OS isolation. The control ran first. Both agents ran extra tests despite the command restriction and made changes before declaring completion. The frozen files therefore represent first completed deliveries, not first edits. One pair cannot establish a general effect. Trae token usage and rework were not measured.

The control received no decision. We did not test a repository ADR, a pasted rule or an alternative retrieval system. A plain document could provide the same information if an agent reads it. The evidence supports reuse through this particular bridge, not a claim that Meko beats written ADRs. A fair follow-up would provide the same decision in a tracked file, verify access, counterbalance order and repeat with the same acceptance criteria.

The hashes allow consistency checks against the supplied materials. They are not independent timestamps or signatures. This packet cannot authenticate the private service history, prove model attention, or repeat the separate health experiment.
