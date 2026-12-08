## A backward staggered clip falls back to playing when every subject is already behind its clock
- where: apps/playground/src/blits/clip.ts:171 (clipOf)
- scenario: Give a 1,000 ms single-pass voice rate -1, seek 200, and stagger '(s) => 300'. Every subject starts at local time -100 and the clock keeps decreasing. passWindow finds no entry, but clipOf draws 200 ms of playback from its unstaggered fallback. The clip should show no playing interval.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no reachable subject and no stagger calculation share the same fallback
- confidence: sure

## A stopped staggered voice uses the wrong subject time to decide whether its clip is open
- where: apps/playground/src/blits/clip.ts:160 (clipOf)
- scenario: Give a 1,000 ms voice rate 0, seek 100, and an all-subject delay of 200 ms. Each subject holds at local time -100 and shows nothing without freeze, while playOf sees 100 and draws an open clip.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stopped playback is evaluated on the voice clock before subtracting subject delay
- confidence: sure

## A forward-playing child of a reverse owner draws hit ticks from the wrong origin after a seek
- where: apps/playground/src/blits/clip.ts:178 (clipOf), apps/playground/src/blits/clip.ts:337 (placeFrom)
- scenario: Cue a reverse owner at seek 1,000 and a child at owner time 500 with rate -1, seek 300, a 400 ms pass and a hit at 100. The child clock crosses 0 at score time 200 and 100 at 300. The clip starts at 200 after reverse placement, then its retained tickStart of -300 makes the first tick land at 0.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: relocating the playback window retains a hit origin relative to the original cue
- confidence: likely

## An owner can store span settings that the compiler never uses
- where: apps/playground/src/blits/composition.ts:148 (Group)
- scenario: A typed caller can build a composition with kind 'owner' and span: { duration: 600, order: 'queue' } in the same group. groupSpecOf ignores those settings and load rejects the serialized composition. The owner variant should reject the span-only field.
- evidence: read
- severity: low
- fix: apps/playground/src/app/GroupPanel.tsx, apps/playground/src/blits/groupEdits.ts
- size: design
- cause: group kind does not discriminate the span settings field
- confidence: sure

## A reverse owner hides the beginless portion of an endlessly looping child on the score
- where: apps/playground/src/blits/clip.ts:255 (entryOf), apps/playground/src/blits/clip.ts:200 (passWindow)
- scenario: Set an owner to rate -1 with seek 1,000. Give its child start 500, rate -1, loop true and a 400 ms keys patch. At score time 0 the child has started on its owner's clock and reads -500. The engine's beginless loop plays at that time. The score window clips the child to nonnegative local time and starts its bar at 500.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the reverse window assigns a lower pass boundary to a beginless voice
- confidence: sure

## A fixed pointer radius with an inline easing exhausts its circle cache during playback
- where: apps/playground/src/blits/pointer.ts:12 (easeKey), apps/playground/src/blits/pointer.ts:59 (Pointer.aroundIn)
- scenario: Set a voice's weight expression to '(s) => around(5, { ease: u => u * u })(s)' in the playground. The radius and curve stay fixed but each weight read allocates a fresh function key. After 128 reads, the pointer scope throws and the weight expression falls back to zero, turning the voice off during ordinary playback. The circle budget should track the fixed circle independently of repeated easing callbacks.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the leaky cache dimension is callback identity instead of the pointer geometry
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/color.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts
apps/playground/src/blits/weight.ts

<!-- done: 6 findings, files read: 8 -->
