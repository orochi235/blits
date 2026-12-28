## Backward loop scrubbing shows the last key while the stage shows the first
- where: apps/playground/src/app/PatchPanel.tsx:97 (elapsedForPhase)
- scenario: Reverse a three-pass 1000 ms keys voice at elapsed 1300 ms, pause the mix, and scrub to the right end. The seek writes 2000 ms. The panel passes the reverse-edge flag and shows phase 1000, but the engine's keyed read at 2000 starts pass three at phase 0. The stage should show the end of pass two under the playhead.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: the panel and keyed playback assign opposite sides of an internal boundary
- confidence: sure

## Scrubbing to a finite patch's last key never reaches a held channel's final value
- where: apps/playground/src/app/PatchPanel.tsx:97 (elapsedForPhase)
- scenario: Use a forward one-pass 1000 ms keys patch with freeze-after enabled, scale moving from 1 to 2, and a scale wait of 1000 ms. Pause the mix partway through and scrub to the right end. The seek subtracts an epsilon from 1000, leaving scale at 1 when the last key says 2. The terminal boundary has no following pass and should be reachable.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: line
- cause: the internal-boundary adjustment also applies at the terminal boundary
- confidence: sure

## The timeline offers scrubbing after the voice has left
- where: apps/playground/src/app/PatchPanel.tsx:313 (PatchPanel)
- scenario: Let a one-shot keys voice finish without freezing, then drag its timeline ruler. The player still has the handle and supplies onSeek, so the panel enables scrubbing. The finished handle ignores the seek and the stage and playhead stay put. The ruler should indicate that scrubbing is unavailable when the handle can no longer take seeks.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: callback presence stands in for a seekable voice
- confidence: sure

## Editing one channel's key curve also changes other channels at the same stop
- where: apps/playground/src/app/PatchPanel.tsx:366 (PatchPanel)
- scenario: Open a keys patch with turn and scale together in its last stop, then change the incoming curve in the scale key's editor. Both scale and turn now use the new curve, overriding even a turn-specific ease. The per-key editor should change the selected key's incoming curve. A stop-wide edit would need to identify all the channels it changes.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts, apps/playground/src/app/KeyEditor.tsx
- size: function
- cause: the per-channel editor writes the shared stop's ease
- confidence: sure

## The wave phase stepper can step a valid wave out of playback
- where: apps/playground/src/app/WaveFields.tsx:32 (waveNodes)
- scenario: Switch a voice to wave, which starts at phase 0, then press ArrowDown on its phase field. The unbounded stepper writes -0.05 and the compiler omits the wave from playback. Stepping down at the phase field's lower endpoint should leave the wave at phase 0.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/WaveFields.tsx
- size: line
- cause: the phase number control has a step but no bounds
- confidence: likely

## Files read

apps/playground/src/app/ChannelTiming.tsx
apps/playground/src/app/EaseField.tsx
apps/playground/src/app/KeyEditor.tsx
apps/playground/src/app/PatchLive.module.css
apps/playground/src/app/PatchPanel.tsx
apps/playground/src/app/WaveFields.tsx
apps/playground/src/app/useScore.ts

<!-- done: 5 findings, files read: 7 -->
