## An owner seek starts a pending child at the exact edge while running backward
- where: src/engine/mix/hosts.ts:260 (handleHost)
- scenario: On an ordinary owner with a pending child at elapsed 500, turn the owner backward and seek it to exactly 500. The seek calls begin for the child. The regular starts predicate rejects equality on a backward-running owner because the child would leave as it starts. The seek can therefore link and mark a child as begun even though the next tick takes the owner's clock away from its start.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: seek uses an inclusive comparison in place of the shared start predicate
- confidence: sure

## Moving a subject into a spare plot slot can leave it out of the spatial grid
- where: src/engine/mix/plot.ts:86 (put)
- scenario: Plot a large list into a buffer with spare room and build the grid. Plot a shorter list with spare room and build again, leaving the grid's larger home array allocated. Place a new subject just past the shorter list and put it into the cell whose number remains in home at that index. Grid.put sees matching cell numbers and skips both the rebuild and the stray list, but the fresh grid's order contains only the shorter list. A bounded fill misses the new subject while a direct distance test sees it.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts, src/values/geometry/grid.ts
- size: function
- cause: new plot indices can inherit stale grid home entries
- confidence: sure

## Lanes miss history enabled through a shared transport
- where: src/engine/mix/hosts.ts:119 (laneHost)
- scenario: Create a history-enabled transport and put a mix with lanes on it. Mixer constructs the lane host before copying transport.history into mix.opts. The host captures keeps as false permanently, so lane fills skip their history hooks, including remember, which stamps when a subject was first met and snapshots its record. Equivalent lanes on a standalone history-enabled mix take those hooks.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: lane host snapshots history before transport options are inherited
- confidence: sure

## A later scheduled fade can replace the natural end of a voice frozen only before its start
- where: src/engine/mix/move.ts:228 (visitOne)
- scenario: Play a forward one-shot from 0 to 100 with freeze set to before and no default fade out. Schedule fade at 150 over 200. Syncing at 100 removes the voice naturally, but jumping from 0 to 160 starts the explicit fade from 150 because freezesBefore bypasses the end-time check. The voice then remains fading, although it has already passed its non-frozen end.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: scheduled-fade precedence checks both freeze flags instead of the exit edge
- confidence: sure

## A numeric fade scheduled before a pending voice's start misses its requested time
- where: src/engine/mix/move.ts:223 (visitOne)
- scenario: At mix time 0 cue a voice to start at 500 and schedule fade at 100 over 50. The public fade option and the out and end marks put the fade at 100 through 150, and issuing the same fade at time 100 acts on the pending voice immediately. Scheduling it in advance leaves the voice pending until 500 and starts a fade from 500 instead, so it can contribute after its advertised end.
- evidence: read
- severity: medium
- fix: src/engine/voice/due.ts
- size: function
- cause: pending voices ignore explicit fade deadlines until they start
- confidence: sure

## A rate reversal can hide a one-shot's earlier natural end
- where: src/engine/mix/move.ts:239 (visitOne)
- scenario: Start a 100 ms one-shot at time 0 and ramp its rate from 1 to -1 over 800 ms. It passes elapsed 100 near mix time 117, turns at 400, and is back at elapsed 150 at mix time 600. A sync at 120 finds it over and retires it with the default zero fade. Jump straight to 600 and visitOne processes the turn first, then checks only the opening edge because the clock is running backward. The voice is still live after it should have left.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reversal discards the opportunity to process an edge crossed before the turn
- confidence: sure

## A nested probe can give a sharing patch's newly kept state to the wrong subject
- where: src/engine/mix/hosts.ts:206 (stateful)
- scenario: A shareable function patch with no declared state reads subject A, probes B on the same mix, then uses setting.keep to save A's data. The nested probe takes the general path and leaves B as mix.sending.subject, even after returning to A. When the outer read detects the first keep, stateful passes B to unshare, which assigns the shared record to B if B was sighted. A loses its state and B can inherit A's data.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/lanes/keys/fill.ts
- size: function
- cause: keeper identity is read from mutable ambient probe state
- confidence: sure

## A handle seek can report an exact rebuild under an input-weighted owner
- where: src/engine/mix/hosts.ts:191 (seekDoubt)
- scenario: Give a stateful child a fixed step and have its step accumulate setting.weight. Put it under a plain owner weighted by an external level signal, change the level, and seek the child. The rebuild uses the current owner input and cannot reproduce the previous accumulation, but seekDoubt checks only the child's own weight and returns exact. Projection's doubt check already recognizes an input weight on an ancestor.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: seek doubt ignores input weights inherited from owners
- confidence: sure

## Files read

src/engine/mix/hosts.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts

<!-- done: 8 findings, files read: 3 -->
