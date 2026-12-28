## A mark announced after a same-frame drop survives an archive cut
- where: src/engine/history/unpage.ts:165 (cut)
- scenario: On a stored transport with two mixes, drop the first mix and then announce a scored mark on the second in the same frame. Advance until the mark and frame page out. Prepare and seek back to that exact frame. The seek lands before the drop and removes the post-drop mark from the live list, but the archive cut retains it because its sequence equals the cut sequence. Make a host call to branch from there and advance without announcing the mark again. A subsequent preparation and restore can reinstall the discarded mark from the previous branch.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/seek/seek.ts, src/engine/marks/listed.ts if the discard is tracked alongside the pager
- size: design
- cause: frame-only archive cut ignores the announcement-order boundary
- confidence: sure

## A reset-only send row can retain the step count from the row it replaced
- where: src/engine/history/unpage-voice.ts:244 (unlog)
- scenario: Archive a frame where a stateful patch sent events, then prepare and seek to that frame. While still in that frame, seek the voice back to its start and probe so it rebuilds without sending a step. Advance and prepare an older time shortly before the reset-only row pages out, so the cached load includes the archived positive count and is still fresh when paging appends the new row. On restore, unlog processes the original count and then adds the new reset without clearing the count. A seek to that frame reads the old count after the reset and can suppress sends from the rebuilt life.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts if replacement rows are merged before restoration
- size: function
- cause: a replacement reset preserves a superseded count for its frame
- confidence: likely

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 2 findings, files read: 4 -->
