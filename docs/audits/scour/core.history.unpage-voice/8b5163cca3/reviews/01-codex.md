## Retrying a failed whole-voice page overwrites an earlier life's send count
- where: src/engine/history/sent-pages.ts:77 (pageSent)
- scenario: Probe a stepping voice, drop its subject, and probe it again in the same frame so two lives send. Let the first leaving expire, then let the voice retire with the second life still holding that frame's count. When pageVoice archives the voice, it writes the combined send row and commits SentPages before packing the voice. If the patch's pack throws on that attempt and succeeds on retry, pageSent no longer has the earlier life in the second life's log. The retry replaces the combined store row with a row for only the second life. Rewinding to the first life loses its send count and can resend recorded steps.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts
- size: function
- cause: shared send state consumed before whole-voice paging succeeds
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/sent-pages.ts
src/engine/history/then.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 1 findings, files read: 6 -->
