## Forward clips end too soon after a negative cue seek
- where: apps/playground/src/blits/clip.ts:60 (playOf)
- scenario: Cue a one-pass, 1,000 ms voice at rate 1 with seek -200. The voice clock starts at -200 and reaches its end 1,200 ms after the cue. The score clamps the starting clock to zero and ends the clip at 1,000 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: negative cue seek is discarded in duration calculation
- confidence: sure

## Finite reverse clips end too soon when cued beyond their last pass
- where: apps/playground/src/blits/clip.ts:56 (playOf)
- scenario: Cue a one-pass, 1,000 ms voice at rate -1 with seek 1,500. Blits starts the clock at 1,500 and reaches zero 1,500 ms after the cue. The score caps the starting clock at 1,000 and shows the clip ending 500 ms early.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: starting clock clamped to nominal span
- confidence: sure

## Repositioning a reverse-owned clip can leave a stale partial-pass offset
- where: apps/playground/src/blits/clip.ts:152 (placeFrom)
- scenario: A reverse-owned finite clip originally has a nonzero pass offset from a partial seek. If the group start truncates its displayed length to an exact pass boundary, the replacement timing omits into, so Object.assign leaves the original offset and the score draws an extra divider.
- evidence: read
- severity: low
- fix:
- size: line
- cause: merging optional timing fields without clearing stale values
- confidence: likely

## Valid around expressions can compile without the positions they need
- where: apps/playground/src/blits/pointer.ts:45 (usesAround)
- scenario: Set a weight expression to around /* soft edge */ (2), or pass around as a value to a helper. The JavaScript evaluates and returns a valid signal, but the string test misses the call and compile skips plot. The signal then returns zero everywhere or fails bounded cue setup.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/compile.ts
- size: function
- cause: textual call detection gates position registration
- confidence: sure

## Calling around inside a weight callback retains a new circle on every read
- where: apps/playground/src/blits/pointer.ts:36 (Pointer.aroundIn)
- scenario: Use s => around(2)(s) in a live weight. Each probe adds a new circle even though the temporary signal can be collected immediately. The retained array and the work done on every pointer move grow with playback time.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: unbounded strong retention of ephemeral signal circles
- confidence: sure

## A stagger result can crash both the score and flow preview
- where: apps/playground/src/blits/clip.ts:22 (spreadOf)
- scenario: Enter a stagger such as () => Symbol(). Compilation succeeds and the callback returns normally, but Number throws outside the guarded call, aborting the score render. The same coercion in the flow preview aborts its render instead of treating the result as unknown.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stamps.ts
- size: function
- cause: unsafe coercion outside expression fallback
- confidence: sure

## Stagger previews discard the live around binding
- where: apps/playground/src/blits/stamps.ts:44 (delaysOf)
- scenario: Use around(2) as a stagger signal on a centered grid. The built mix has plotted positions and returns nonzero delay near the pointer. The Flow preview has no around binding and omits the grid, or shows zero when the call is wrapped inside the callback. The Score preview uses the same reduced scope and loses the spread.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts, apps/playground/src/blits/clip.ts
- size: design
- cause: preview scope differs from the mix scope
- confidence: sure

## Disposing the player leaves its booker hooked
- where: apps/playground/src/blits/events.ts:32 (EventLog)
- scenario: Unmount a player with future bookings. Player.list(false) closes the mixes, which only removes them from the panel. The log cancels the booker only on a subsequent attach, so pending bookings remain uncanceled and a retained transport can keep calling into the disposed player.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: booking lifecycle lacks teardown
- confidence: sure

## A SyntaxError during expression evaluation loses its author line
- where: apps/playground/src/blits/expr.ts:76 (compileIn)
- scenario: Initialize a weight with a multiline expression that calls JSON.parse on invalid JSON before returning the callback. The expression itself parses, and the thrown error's stack identifies the failing author line, but compileIn treats the exception as a source syntax error and reports no line.
- evidence: read
- severity: low
- fix:
- size: function
- cause: function construction and evaluation share syntax error handling
- confidence: sure

## Score clips ignore inherited freeze
- where: apps/playground/src/blits/clip.ts:104 (clipOf)
- scenario: Give an owner freeze after and put a finite keyframe voice under it with no explicit freeze. The child holds its last pose through the owner's freeze setting, but the score leaves its post-end hatch off.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: clip hatch uses only the child's authored setting
- confidence: sure

## Score clips draw fades under reduced motion
- where: apps/playground/src/blits/clip.ts:101 (clipOf)
- scenario: Enable the composition's reduce option and give a voice a 400 ms fade-in. Blits removes that ramp, but the score still draws a 400 ms slope and puts the fade-in handle at its end.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: score envelope ignores effective reduced motion
- confidence: sure

## Empty-string tag selection disagrees between booking and draining
- where: apps/playground/src/blits/events.ts:43 (EventLog.attach)
- scenario: Set the event log's public tag to the empty string before attaching. The booker takes marks and hits for every tag, whereas drain collects only events with an empty-string tag. Since the cleanup drain is skipped, unmatched sent events also accumulate.
- evidence: read
- severity: low
- fix:
- size: line
- cause: truthiness checks disagree with the undefined-only tag sentinel
- confidence: sure

## Unnamed builds create unnamed mixes for the score and diagrams
- where: apps/playground/src/blits/compile.ts:83 (compile)
- scenario: Open the Score or Flow tab. Its auxiliary composition build omits opts.name, and compile creates the full mix and any solos without names. CLAUDE.md requires a name for every mix, including those created by demo code.
- evidence: read
- severity: low
- fix:
- size: line
- cause: optional caller name passed through without a default
- confidence: sure

## Solo builds duplicate announcements on a named score
- where: apps/playground/src/blits/compile.ts:87 (compile)
- scenario: Play a composition with two voices and a single announcement on a named score. The full mix and both solos announce it on their shared transport. Each mix sees all announcements on named scores, so the full mix's Marks and Booked lists show three copies of the same composition mark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: transport-wide announcements repeated per mix
- confidence: sure

## An endless child is drawn past the point where its reversing owner leaves it
- where: apps/playground/src/blits/clip.ts:129 (enteredAt)
- scenario: Start an owner at seek 1,000 and rate -1 with a normally forward, endless child at owner time 200. The child can already be playing at the owner's start and leaves when the owner runs back to 200. The score treats its effective backward clock as an endless reverse cue, computes no entry point and draws an open clip starting at the child's departure mark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inherited reversal treated like a child cued in reverse
- confidence: likely

## A NaN voice weight masks valid weights on the same channel
- where: apps/playground/src/blits/stamps.ts:19 (stampWeights)
- scenario: On a subject, one scale voice returns NaN from a weight expression such as s => s.x / s.x at x=0, and a second scale voice has weight 1. The non-finite weight poisons Math.max, so the channel stamp gets NaN instead of showing the strongest valid contribution.
- evidence: read
- severity: low
- fix:
- size: line
- cause: non-finite sample passed into maximum
- confidence: sure

## Files read

apps/playground/src/blits/both.ts
apps/playground/src/blits/clip.ts
apps/playground/src/blits/compile.ts
apps/playground/src/blits/events.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/outline.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stage.ts
apps/playground/src/blits/stamps.ts

<!-- done: 16 findings, files read: 10 -->
