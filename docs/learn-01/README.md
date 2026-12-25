# LEARN-01 — Learning from review

Exploratory follow-up to MET-01. A lesson from Copilot's review and the independent evaluator was written by Codex to a new local Meko datapack. This is a synthetic Node HTTP task, not client code.

## First submissions (one per condition)

| Condition | HTTP groups | Object-header case |
|---|---:|---|
| No memory | 7/8 | Failed |
| Local ADR | 8/8 | Passed |
| Meko memory | 7/8 | Failed |

The same OpenCode Desktop / DeepSeek V4.1 Flash 1214 Free model, initial server, and [prompt](prompt.txt) were used in three separate manually supervised sessions and folders, in this order. Each session ran a single read client, then edited only server.mjs. The control received an empty JSON list; the ADR and Meko conditions received the same single [lesson](lesson.txt). The bridge delivered 512-byte padded frames and checked a SHA-256 receipt. The two informed payload hashes match exactly. The Meko bridge read from the dedicated local datapack, verified unique ID, author, datapack and text hash; the ADR bridge read the same text from a local file. No fallback. These are recorded receipts, not independently authenticated server metrics. Private IDs, desktop screenshots and local paths are not included.

The Meko first submission did not improve over the control. Local ADR did better in this one trial. This does not establish ADR superiority or Meko superiority: one observation per arm, fixed order, manually supervised application-level separation (not OS isolation), no comparable token telemetry, no guaranteed control of inherited global configuration.

## Separate repair demonstration

Dot reviewed the failed Meko first submission using the fixed independent evaluator, found that getHeader may miss headers written directly through writeHead, and saved a new [review diagnosis](review.txt) to the same dedicated LEARN-01 datapack exactly once. A new DeepSeek session received a separate [repair task](repair-prompt.txt) and retrieved the diagnosis through Meko before editing a copy of the failed implementation. The same evaluator measured **8/8** on that first repair (7/8 before); the prior three submissions remain unchanged. This is a targeted, post-comparison correction, not a fourth treatment arm and not evidence that Meko caused better scores than providing the same diagnosis another way.

Earlier setup attempts were retained privately: Trae not eligible under stricter initial protocol; isolated OpenCode CLI attempt stopped before any acknowledgement or code delivery due to a transport-or-local-filter failure (no confirmed 429 or token consumption). The completed manual trial did not reuse the failed attempt or its session.

## Replay recorded outputs

From this directory, run **node replay.mjs** with Node 22 (tested 22.16.0). No npm installs, model calls or Meko connection required. The four frozen submissions are executed against the same HTTP evaluator (eight groups, nine cases) using isolated child processes and loopback HTTP. The script checks exact source hashes and compares all case outcomes to recorded.json. This reproduces evaluation, not model inference or historical memory access. All code and text here are synthetic. The source copies, evaluator and receipts are preserved; no personal paths, credentials or private IDs are included.
