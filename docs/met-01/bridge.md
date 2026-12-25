# MET-01 read path

Codex saved the approved decision once through the local MCP adapter. Trae and GitHub Copilot read through a one-connection Windows pipe to an evaluator process using the Meko CLI. Neither reader used a native IDE connector.

The following pseudocode summarizes the recorded bridge logic. It omits machine paths, service names, record and author identifiers, storage details, error logging, smoke modes and review-specific diff assembly. It is not a runnable replacement.

```text
accept one "decision" request, then stop listening
if control:
    reply [] immediately, without opening a connection to Meko
else:
    rows = meko-cli search metrics --source memory --datapack <dedicated pack> --json
    match = first row in results.memory with
            id == saved record id AND metadata.meko_datapack_id == dedicated pack
            AND agent_id == expected author
    if missing or match.memory != approved decision text: fail
    reply [{id: match.id, memory: match.memory}]
on "received" acknowledgement: record local delivery time and returned ids
```

The evaluator chose the mode outside the agent folder. The control path returned before any datastore call. The treatment and reviewer saw the record identifier in the response, not in the prompt. No identifier is included here. The search used the word `metrics` because searching by the ADR name did not return the row. The final bridge checksum superseded an earlier freeze entry before the two prompts. The later review used a separate review bridge.

## Sanitized delivery summary

Times below are UTC on 24 December 2026, from the evaluator acknowledgements. The content column summarizes local comparisons with the single ADD record. These times are not a benchmark.

| Reader | Acknowledged | Content |
| --- | --- | --- |
| Trae, control | 20:34:56.245 | Empty list |
| Trae, treatment | 20:40:49.966 | One matching ID |
| Copilot, initial review | 20:49:46.466 | Same ID |
| Copilot, follow-up | 20:51:39.023 | Same ID |

The report places each implementation acknowledgement before the first observed source edit. Modification times alone cannot prove the first edit time. An acknowledgement establishes client delivery, not model attention. The first review was inconclusive because the terminal truncated output. A fresh session received compact production diffs without tests and identified defects in both versions. The packet includes the complete first review inputs, not a reconstructed follow-up conversation.

The optional local check in the [main README](../../README.md) uses a new synthetic fixture and different plumbing. It cannot verify the original private receipt.
