## A pending next anchor can skip its selected voice as soon as that voice leaves
- where: src/engine/time/resolve.ts:375 (pickMark)
- scenario: Without history, cue two non-looping, non-freezing voices named `beat` whose ends are at 100 and 600. Cue a follower with `anchor.start: { after: { name: 'beat', resolver: 'next' }, by: 200 }` before either ends. It first picks 100 and waits to start at 300. Once the first beat retires and a sync passes its end, the still-cued second beat replaces it and moves the follower to 800. The pending-next rule in `docs/decisions.md` calls for keeping the selected mark through the offset wait, including across coarse frames.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: remembered voice mark supplies only a cutoff, while departure filtering and fallback priority can discard the selected mark
- confidence: sure

## A numeric start anchor stays pending when its host timestamp arrives under a held drive
- where: src/engine/time/place.ts:177 (startNext)
- scenario: Follow the held-drive sequence in `test/engine/time/transport/drive.test.ts` that schedules a voice for host time 1000, reverses into the history floor, and syncs at 1000 while the drive is still held. Express the same timestamp as `anchor: { start: 1000 }`. The voice stays pending. With a plain `start: 1000`, the pin triggers a frame at 1000. The numeric anchor is only checked once placement runs, and steady held syncs run no placement without a stir or a due pin.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: held-drive wake detection omits host timestamps in placements
- confidence: sure

## A nested voice's start mark can precede the floor that opens its owner
- where: src/engine/time/place.ts:34 (startOf)
- scenario: Hold a scored outer owner's clock at zero. Anchor a nested owner under it to a scored announcement at 200, then cue a child with `start: 0` under the nested owner. The nested owner gets local start zero and mix floor 200. The child's start mark maps zero through both clocks to the time the outer clock stopped because `startOf` applies only the child's own floor. A top-level voice that follows the child's start by score can begin before 200 even though the child cannot start until its owner opens.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: start projection ignores inherited mix-time floors
- confidence: sure

## Files read

src/engine/time/anchor.ts
src/engine/time/cue-layer.ts
src/engine/time/place.ts
src/engine/time/resolve.ts
src/engine/time/sample-clock.ts

<!-- done: 3 findings, files read: 5 -->
