## A restored keep can give a later owner the value of a nested initializer
- where: src/engine/voice/setting.ts:38 (keeping)
- scenario: A function patch keeps an outer object whose initializer also keeps a numeric counter under a second owner, then keeps a third value outside that initializer. After a history-store page and restore, the outer keep consumes the first saved value without running its initializer. The third keep consumes the counter's value instead of its own, so the patch reads the wrong state or throws using it.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts
- size: design
- cause: positional restoration skips nested calls
- confidence: sure

## Seeking back makes a paused reverse-frozen voice live
- where: src/engine/voice/voice.ts:761 (Voice.stateAt)
- scenario: Cue a finite patch at rate -1 with freeze before and history enabled. Let it reach its first frame and become frozen, then set its rate to 0 and sync. The live update preserves its frozen state at rate 0. Seek back to that paused frame from a later one and the handle reports live because reconstruction tests only the forward end when the heading is zero.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: freeze reconstruction loses prior state at zero rate
- confidence: sure

## A forward projection can lose a subject fade when the live mix finishes it
- where: src/engine/voice/voice.ts:918 (Voice.copy)
- scenario: Start a 100 ms subject fade, make a projection 50 ms into it, and sync the live mix past the fade's end before probing the projection. With no replayed calls to trigger the map copy in playTo, the projection shares the parts map. Live completion deletes the ramp from that map, so the projection reads without the halfway fade it should show.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/ahead.ts, src/engine/history/tape/project.ts
- size: function
- cause: projection shares mutable subject fade maps
- confidence: sure

## A paused child gets a false end mark when its owner reverses
- where: src/engine/voice/voice.ts:730 (Voice.endsAt)
- scenario: Start an owner and its 400 ms child, pause the child at 100 ms, then reverse the owner. The child's elapsed time stays at 100 ms, but endsAt treats it as backward because only the owner reports backs. The inverse of the child's zero-rate clock returns the pause anchor for elapsed 0, so marks reports a finite out and end for a child that never reaches its first frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: direction parity treats a stopped clock as forward
- confidence: sure

## Files read

src/engine/voice/setting.ts
src/engine/voice/voice.ts

<!-- done: 4 findings, files read: 2 -->
