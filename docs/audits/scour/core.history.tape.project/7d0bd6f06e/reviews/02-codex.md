## An instant subject fade can rewrite the frame already read
- where: src/engine/history/tape/project.ts:210 (copyBack)
- scenario: With history, read subject A in frame F, then instantly fade subject B out of a voice that has never met B. Sync again, project F, and probe B. The copy rejects B because the fade is stamped F, although the cut excludes changes made after F was read and the voice would have reached B at that cut.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/subject/subject.ts
- size: design
- cause: subject fade reconstruction uses frame numbers without distinguishing before-read and after-read changes
- confidence: sure

## A backward projection without history accepts voices driven by changing external input
- where: src/engine/history/tape/standing.ts:14 (unfit)
- scenario: Cue a stateless patch with `reads: ['level']` that writes the host's level to a channel. Probe at 100, change the host level and sync at 200, then project 100 without history. The projection accepts the voice and evaluates it against the current host. A weight marked as external input likewise passes this check on numeric channels. These voices should fail the documented clock-only requirement.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the clock-only eligibility check omits host reads and external weight signals
- confidence: sure

## A nested read ahead can hang when its tape is already replaying
- where: src/engine/history/tape/ahead.ts:41 (playAhead)
- scenario: After seeking back on a taped mix, project past a recorded cue. While the copy moves to the cue's frame, a guarded `reduce` callback projects the same live mix past the cue. The inner replay returns immediately because the tape is already being walked, but the inner projection keeps selecting the same due entry and never returns.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: the projection loop treats replay's reentry guard as a successful stop with work remaining
- confidence: sure

## A carried delayed record keeps its old step origin when its start moves earlier
- where: src/engine/history/tape/copy.ts:229 (carry)
- scenario: Probe a stepped voice for a subject with a long stagger before its delay runs out. Record a voice-rate increase that brings the subject's start forward, then seek to before the increase and project just past the new start, while still before the original start. The copy can change the record's `since` without moving `stepped`, causing a variable-step patch to receive a negative first `dt` instead of the time since the new start.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: carrying a waiting record recalculates its start without retiming its initial step
- confidence: likely

## A voice gated out by a channel's band still contributes its doubt
- where: src/engine/history/tape/doubt.ts:27 (doubts)
- scenario: Configure a band with `on: 0.6, off: 0.4` and give a voice writing a channel without a rest an external-input weight of 0.2. The fold leaves the channel untouched, but `assess` returns `held` because the voice had positive weight and supplied a delta. The channel should reflect only the voices that actually fed it.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts, src/engine/fold/roles/roles.ts
- size: design
- cause: doubt is inferred from weights and deltas before channel-level gating
- confidence: sure

## Projecting the wake of a sleeping cue writes the live voice's initial controls
- where: src/engine/history/tape/copy.ts:46 (copyAhead)
- scenario: Put a mix with history to sleep by reading it as inert, cue a voice with the default start, and project ahead without syncing. The copy wakes at the projected time and writes that time to the original voice's `first.start` and `first.anchorNow`. This changes the saved cue controls despite the read-only projection.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/voice/voice.ts
- size: line
- cause: the projection shares the cue's mutable initial controls
- confidence: sure

## A backward projection uses the reduced-motion result from the last sync
- where: src/engine/history/tape/project.ts:101 (projectAll)
- scenario: Use a `reduce` callback and a stateful patch with fixed steps. After syncing with reduction off, switch the callback to return true and project a past time that requires catch-up. The copy uses fixed steps because it inherits the value sampled at the last sync. The documented current reduced-motion setting should make it take one step instead.
- evidence: read
- severity: low
- fix: src/engine/history/tape/copy.ts
- size: line
- cause: historical copies inherit the live frame's cached reduced-motion flag
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/doubt.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts
<!-- done: 7 findings, files read: 5 -->
