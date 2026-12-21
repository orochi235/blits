## Retrying a failed voice archive can erase an earlier subject life's send counts
- where: src/engine/history/sent-pages.ts:78 (pageSent)
- scenario: A stepping subject sends, is dropped, and is probed and sends again in the same frame. Its first life ages out while the second life still holds that frame as its send-log seed. Retire the voice and make the store fail the first write of its voice row. The preceding send write succeeds and commits, clearing the first life's carried row from the second life's log. On retry the second life writes that frame again with only its own count. The store replaces the combined row, so a later restore loses the first life's count and can send its events again.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts
- size: function
- cause: carried send rows are consumed before the enclosing retirement can be retried
- confidence: sure

## Batched history records can all retain the last state serialized by a patch
- where: src/engine/history/pack.ts:113 (packHeld)
- scenario: A patch implements its documented serializer with one reusable plain object, copying the current subject's scalar state into it on each call. Two subjects leave and expire together with different state. Their pack results both refer to the scratch object until the batch is handed to the store. Even a store that immediately structured-clones the batch receives the second subject's state twice.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts
- size: line
- cause: serializer output is retained by reference across calls
- confidence: sure

## Re-paging a partially restored keep record loses identities already rebound to the live patch
- where: src/engine/history/pack.ts:97 (packHeld)
- scenario: A descriptor rebuilds a patch with two owners whose keeps are conditional. The first read only asks for the first owner, binding its archived value while leaving the second value in the positional queue. Drop the subject and let that record page again. Restore this page against the same still-live patch and ask for the second owner first. The new pack contains only positional values, so the second owner receives the bound first owner's state. The still-live first owner should retain its identity across that second paging.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts
- size: design
- cause: packing a mixed bound and positional keep record drops all owner IDs
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/sent-pages.ts
src/engine/history/then.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 3 findings, files read: 6 -->
