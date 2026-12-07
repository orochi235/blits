## A late sync starts an anchored fade after the voice had already ended
- where: src/engine/mix/move.ts:225 (visitOne)
- scenario: Cue a forward-playing 100 ms voice with `freeze: 'before'`, a 10 ms fade out, and `anchor: { out: 200 }`. Sync at 0 and then 205. The scheduled fade wins because the guard excludes voices that freeze before, so the voice is still fading at 205. Syncing through 100 first starts the natural fade and retires the voice at 110. The same voice should retire at 110 in either sequence.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: scheduled-out precedence checks both freeze directions regardless of playback direction
- confidence: sure

## A history drop retains a plotted subject after the retention window closes
- where: src/engine/mix/move.ts:546 (forget)
- scenario: With finite in-memory taped history, plot an object subject, drop it, release the host's references, and keep syncing without further calls to `place`, `plot`, or `drop`. `Places.drop` parks a strong reference so seek can restore the index. Frame expiry never prunes parked indices, so the subject and index stay retained indefinitely after the drop is unreachable.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: line
- cause: parked position indices are pruned only by later placement or drop calls
- confidence: sure

## Announced marks disappear before the booker's late window can see them
- where: src/engine/mix/move.ts:66 (moveTo)
- scenario: On a mix without history, register a booker with `ahead: 5` and `late: 20`, announce a mark at host time 10, then sync at 0 and 15. The first sync is too early to book it. The second prunes the mark before the transport runs the booker, so `take` never receives the mark 5 ms late.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/transport.ts, src/engine/time/transport/book.ts
- size: design
- cause: announcement retention follows mix history alone
- confidence: sure

## Retiring a voice skips unbooked hits from its last pass
- where: src/engine/mix/move.ts:88 (moveTo)
- scenario: Cue a 100 ms voice with a hit at voice time 95 and no fade out. Use a booker with `ahead: 5` and `late: 20` and sync at 85 and 105. At 85 the hit is outside lookahead. At 105 the voice has retired and been pruned before the booker scans, so the hit is lost even though it was played 10 ms ago.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/transport.ts, src/engine/time/transport/book.ts
- size: design
- cause: late hit scans only see voices that survived the current sync
- confidence: sure

## An owner handle reports live weights for unprobed subjects
- where: src/engine/mix/hosts.ts:272 (handleHost)
- scenario: Sync a mix with an owner of weight 0.5 and a live child, then ask the owner handle for `weightOf` a subject never probed. It reports 0.5 where the handle contract promises 0. For a signal owner, the same query can also invoke the signal and populate the owner record before a probe. For a previously probed subject, changing the owner's numeric weight changes the answer even before another probe.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/fold/weigh.ts
- size: design
- cause: the owner branch computes a fresh weight instead of looking up a probed weight
- confidence: sure

## Replotting the same live objects accumulates finalizer registrations
- where: src/engine/mix/plot.ts:42 (plot)
- scenario: A host repeatedly replots its list of long-lived object subjects as their order changes. Each `Places.set` drops the old token array and registers each subject again on the same registry. The old registrations retain their tokens as long as those objects stay alive. Even dropping a subject only unregisters its latest token, so registrations grow with each replot.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: function
- cause: replacing a plot discards its tokens without unregistering them
- confidence: sure

## Replotting can apply a finder's old membership to the wrong subject
- where: src/engine/mix/plot.ts:43 (plot)
- scenario: With lanes disabled, plot subjects A and B in that order and probe a voice whose finder returns index 0 to select A. Replot in order B, A, update the finder to return 1, and probe again before syncing. `plot` installs the new indices immediately but leaves the frame stamp alone, so the finder membership stamped for the old plot selects B and excludes A.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: line
- cause: replacing indices leaves cached finder membership valid for the current frame
- confidence: sure

## A subject appended to a plot can show up only on the general path
- where: src/engine/mix/plot.ts:50 (place)
- scenario: Plot a list with a position array that has spare zero-filled coordinates. Probe a bounded `around` voice to build its grid, then call `place` on another subject before giving it a position. An ordinary probe on the general path reads the spare zeros as a point at the origin and applies the voice, although an appended subject is documented to have no position. A lane using the already-built grid omits the same index because it was beyond the list when the grid was built.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts, src/engine/history/seek/places.ts
- size: function
- cause: array capacity doubles as position validity when allocating a new index
- confidence: sure

## Seeking a reverse-running owner to a pending child's start begins it
- where: src/engine/mix/hosts.ts:260 (handleHost)
- scenario: Start a plain owner, give it a pending child scheduled for owner time 100, and set the owner's rate to -1 before it reaches 100. Seek the owner to 100. The seek starts the child immediately and records a begun frame although the clock is running out of the child's interval. Normal frame movement uses `starts`, which leaves a pending child at this exact boundary pending when the owner is running backward.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: line
- cause: seek uses a direction-independent start comparison
- confidence: sure

## Files read

src/engine/mix/hosts.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts

<!-- done: 9 findings, files read: 3 -->
