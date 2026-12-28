## Packed key rows invoke easing at exact interior stops and can replace the authored value
- where: src/engine/lanes/keys/keyrows.ts:197 (KeyRows.search)
- scenario: Cue one eligible keys voice per subject so they form a crowd, with stops at phases 0, 0.5, and 1. Give the middle stop a step easing that stays below 1 at the end of the segment, or a custom easing such as () => 0.5. At phase 0.5 the packed row interpolates from the first stop using that easing. The regular segment reader returns the authored middle value directly and does not call its easing.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/keyrows.ts
- size: function
- cause: packed search omits the interior stop equality check
- confidence: sure

## Packed rows reuse a custom easing result across voices with different inputs
- where: src/engine/lanes/keys/keyrows.ts:147 (KeyRows.fold)
- scenario: Cue one named keys voice per subject with the same 0-to-100 patch and shared ease u => u ** exponent. Give each voice a weight callback that sets the captured exponent from the subject and returns 1. At phase 0.5, two successive rows whose subjects choose exponents 1 and 2 should contribute 50 and 25, as they do with lanes disabled. Once the crowd is busy, the second row's weight callback still runs, but the packed search reuses the first row's eased fraction and both contribute 50.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/keyrows.ts
- size: function
- cause: easing function identity is treated as proof its result stays constant across rows
- confidence: sure

## Files read
src/engine/lanes/keys/fill.ts
src/engine/lanes/keys/keyfill.ts
src/engine/lanes/keys/keyrows.ts
src/engine/lanes/keys/moved.ts

<!-- done: 2 findings, files read: 4 -->
