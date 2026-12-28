## The End marker is placed using the wrong clock when the mix plays at a different rate
- where: site/src/explainers/kit/player.ts:340 (Player.sync)
- scenario: In the seven-second Voice explainer, configure a fade at 3000 ms and switch the mix rate to 0.5× before the fade. When the fade runs, the player announces End about 4000 host milliseconds later. At half rate those 4000 ms advance the score by only 2000 ms, placing End near 5000 ms instead of 7000 ms. The fixed-sample path makes the same calculation at line 528.
- evidence: read
- severity: medium
- size: function
- cause: score-time distance added to a host timestamp
- confidence: sure

## An active debugger hold lets forward scrubs walk through the simulated hidden interval
- where: site/src/explainers/kit/player.ts:497 (Player.step)
- scenario: In Time's hidden-tab explainer, stop just before the first hidden frame, hold the mix at that time in the debug panel, and drag the explainer scrubber into the hidden interval. When the next fixed-step slot is hidden, the scrub advances the slider and reports a hidden frame while the held mix stays before the window. Live sync checks the hold before taking this shortcut. The scrub should also stay at the held time until the queued move lands.
- evidence: read
- severity: medium
- size: function
- cause: hidden-frame shortcut ignores debugger hold
- confidence: sure

## Forward scrubs stop short after the debugger slows the mix
- where: site/src/explainers/kit/player.ts:234 (Player.seekFrame)
- scenario: Pause an explainer at a grid boundary, set its mix to 0.5×, and ask the explainer scrubber to jump several seconds forward. The first fixed host-time step advances the mix by about 8.3 ms. It stays in the current 16.7 ms score slot, so step returns through follow and at stops walking. seekFrame then returns that partial landing instead of seeking to the requested time. At rate zero, a forward scrub under the same conditions cannot leave the starting frame at all.
- evidence: read
- severity: medium
- size: design
- cause: scrub advancement depends on the playback rate
- confidence: sure

## Boomerang playback turns muted Home voices back on
- where: site/src/explainers/kit/player.ts:404 (Player.reverse)
- scenario: In Home, turn off Wave partway through the forward leg of a boomerang run. Let the reverse leg pass the time of the toggle. The tape restores the earlier nonzero weight, and follow reapplies toggle choices only for an external seek. Wave contributes again in the main and solo mixes while the control and timeline still show it off.
- evidence: read
- severity: medium
- size: design
- cause: reverse playback restores taped weights without the live toggle choices
- confidence: sure

## A host edit after an explainer rewind can erase a scene event permanently
- where: site/src/explainers/kit/player.ts:559 (Player.due)
- scenario: Play the score cut scene past its cut, rewind with the explainer's own scrubber to before the cut, and write a weight to one of the live handles exposed on the frame, as the player tests do. The write branches the tape and discards the recorded cut. The explainer-owned seek retained the previous reached value, so due still classifies the cut as already played and never issues the fade on the new branch. An equivalent debugger rewind lowers reached in the seek listener.
- evidence: read
- severity: medium
- size: design
- cause: event progress survives tape branch replacement
- confidence: sure

## Files read

site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/release.ts
site/src/explainers/kit/voice-switches.ts

<!-- done: 5 findings, files read: 4 -->
