## A role probe can mutate its own mix through a channel callback
- where: src/engine/mix/probe.ts:23 (probe)
- scenario: Give a channel a custom copy function and have it call a mix write. Probe a named role before the first sync or on a mix with no role voices. The rest-pose copy calls the function without raising readDepth, so the write succeeds. The same callback on a normal probe is refused, as required for channel functions.
- evidence: read
- severity: medium
- size: function
- cause: role rest fast path bypasses the read guard
- confidence: sure

## An aside probe can publish a rest answer for a half-linked subject
- where: src/engine/mix/probe.ts:72 (probe)
- scenario: First call atRest to enable rest tracking. When next linking a different subject, let a target callback probe that same subject and then throw once. The inner probe sees the provisional chain and stamps the rest pose. The outer probe unwinds without replacing that stamp. A subsequent atRest returns true from the stamp instead of retrying the link and seeing the non-resting voice.
- evidence: read
- severity: medium
- size: line
- cause: rest stamps ignore the aside flag
- confidence: sure

## Dropping a sibling mix can rewind a live role probe
- where: src/engine/mix/probe.ts:26 (probe)
- scenario: On a shared transport with history, sync and probe mix A, then cue a second member of an existing role on A and drop mix B without syncing again. A regular probe sees the newly cued member. A role probe on A takes the numbered-history path because B was dropped at this time and sequence. That path uses a strict cut that excludes A's cue made after the first probe. The role pose and roleWeights omit a member of the live blend.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: live role probe uses historical projection selection
- confidence: sure

## Files read

src/engine/mix/aside.ts
src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts
src/engine/mix/sent-frames.ts
src/engine/mix/touch.ts

<!-- done: 3 findings, files read: 8 -->
