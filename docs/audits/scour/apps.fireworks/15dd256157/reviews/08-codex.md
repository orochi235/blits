## A beat waiting for tape replay can launch after a different seek
- where: apps/fireworks/src/launch.ts:94 (pace)
- scenario: On a slow frame an automatic beat first launches later than its threshold. Seek back and replay on faster frames until that beat is drained, while the tape's original launch time is still ahead. Then seek forward to after the shell's bloom ends. The pending key survives the seek, and the finished bloom is absent from m.voices(), so tend launches a new shell for an old beat even if auto-launch was turned off in the intervening history.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/launch.ts
- size: function
- cause: pending beat bookkeeping survives seeks and treats a completed replay as a missing cue
- confidence: sure

## The speed readout does not follow the panel's playback rate
- where: apps/fireworks/src/main.ts:57 (showRate)
- scenario: Start at 1×, take the debug panel hold, and choose a slower rate in the panel. The panel changes how far the held clock advances per host frame, while the app still reads m.rate and shows 1.00×. This contradicts the README's promise that the slider and readout follow the panel.
- evidence: read
- severity: low
- fix: apps/fireworks/README.md
- size: line
- cause: the README conflates the mix rate with the panel hold rate
- confidence: sure

## A stalled frame can show a bloom with no bang
- where: apps/fireworks/src/main.ts:83 (start click handler)
- scenario: At 1× launch a shell and stall the visible tab's main thread from 800 ms into its rise until 1200 ms after launch. The bloom at 1100 ms was outside Tone's default 150 ms lookahead on the last frame and is 100 ms late on the next one, beyond the default 50 ms late window. Quarks still draws the burst, but the bang is skipped.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/main.ts
- size: line
- cause: the audio deadline drops hits that the visual driver delivers after a stall
- confidence: sure

## The pacer skips whole passes after a frame stall
- where: apps/fireworks/src/show.ts:103 (pace step)
- scenario: At 2×, a visible frame stalled for about a second can advance the mix by multiple 800 ms passes. The pacer is stepped once at the new pass. If the previous observation was at pass 0 and the next is at pass 2, the equality test skips pass 1 entirely, so its shell never launches.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/show.ts
- size: function
- cause: catch-up handles only adjacent pass numbers
- confidence: sure

## Extra burst instruments stay allocated after the last volley
- where: apps/fireworks/src/sound.ts:128 (burstFor)
- scenario: Turn off automatic launches, click Launch eight times quickly, and leave the show running. The overlapping sounds allocate more than six burst instruments. Even once every sound has finished, the extra synths, filters, and panners stay connected until a later hit for a different shell, because only burst allocation checks for retirement.
- evidence: read
- severity: low
- fix: apps/fireworks/src/main.ts, apps/fireworks/src/sound.ts
- size: function
- cause: idle cleanup runs only when assigning a burst
- confidence: sure

## Files read

apps/fireworks/src/app.css
apps/fireworks/src/frame.ts
apps/fireworks/src/launch.ts
apps/fireworks/src/main.ts
apps/fireworks/src/show.ts
apps/fireworks/src/sky.ts
apps/fireworks/src/sound.ts

<!-- done: 5 findings, files read: 7 -->
