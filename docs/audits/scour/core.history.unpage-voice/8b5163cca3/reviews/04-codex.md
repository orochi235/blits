## A compact archive can restore a prior subject life's send count onto a later life
- where: src/engine/history/unpage-voice.ts:309 (lives)
- scenario: A stateful subject sends at 50 ms and is dropped. The same voice meets that subject again, but the new life emits no sends before it is dropped at 60 ms. With a store returning the documented minimum, prepare and project at 60 ms. The store gives back the leaving at 60 and the last sent row at 50, but not the leaving at 50. Restoration attaches the first life's send count to the second life's record. Preparing and seeking to 55 ms afterward can now use that count to suppress the second life's events on replay. The first life's row should remain archival data without becoming the second life's send count.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: life partition ignores the stored life identifier when a leaving is absent
- confidence: sure

## An archived announcement made after a drop returns after a seek to before the drop
- where: src/engine/history/unpage.ts:165 (cut)
- scenario: On a stored transport, drop a mix and announce a late mark on the transport in the same frame. Sync further so the mark pages, then seek to the drop frame. The seek lands before the drop and removes the mark from live announcements, but the archive cut keeps every row with that frame number. Make a new host call to branch before the announcement, advance, then prepare and project older history. The store still returns the mark under its unique key and restoration installs it again, even though the new branch never announced it.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/types/history.ts
- size: design
- cause: the archive cut cannot express the same-frame boundary used by the live seek
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 2 findings, files read: 4 -->
