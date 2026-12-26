# VERSION-R1: a cross-repository policy update

A synthetic policy-source Git repository approved RETRY-01 revision 1, then revision 2 superseded it. The two complete policy texts, including source commit references, were stored as separate memories in one fresh Meko datapack. Three independent synthetic consumer checkouts received the same task and nine fixed checks; Benja started three new OpenCode sessions manually using the requested free DeepSeek model.

| Context available to consumer | Revision reported | Score against revision 2 |
| --- | --- | --- |
| Local copy deliberately left at revision 1 | 1 | 4/9 |
| Meko: both versions returned by agent-selected search | 2 | 9/9 |
| Local ADR explicitly synchronized to revision 2 | 2 | 9/9 |

The Meko agent searched three times. All returned both exact decision texts; the agent chose revision 2 and reported its source commit. The third query checked whether a later revision existed. Native conversation readbacks contained the application-observed response digests. Later read-only retrievals reproduced all three serialized responses byte-for-byte, matching the historical SHA-256 digests. The response bodies and audit times are included; these were fresh matches, not original raw capture. The stale agent implemented its available version correctly, then failed the five cases changed in revision 2; the fresh ADR and Meko implementations both passed all nine. This illustrates distribution/freshness of centralized decisions without copying an ADR into the Meko consumer. A synchronized ADR works equally well in this test. One run per arm, fixed order, synthetic data, supervised session permissions rather than OS isolation, no token or productivity measurement; do not claim statistical or general superiority. Replay verifies frozen code and recorded digests, not independent authenticity or the model's internal reasoning.

## Reproduce the frozen result

    node docs/version-transfer/replay.mjs

The source-only Git bundle in evidence contains only synthetic policy-source commits, to inspect provenance independently:

    git clone docs/version-transfer/evidence/policy-source.bundle <new-directory>
    git -C <new-directory> log --oneline
    git -C <new-directory> show <commit>:POLICY.md

## Fresh supervised run

    node docs/version-transfer/run.mjs <local-meko-container>

The supervisor creates separate Git checkouts, new datapack, two approval memories, scoped MCP tool, pre-frozen tests and sequential workspace prompts. A human submits each prompt once using the same requested free model. No private credentials are passed to agents. It freezes the first changed implementation and discloses only after all three have completed. No paid fallback or public push.

