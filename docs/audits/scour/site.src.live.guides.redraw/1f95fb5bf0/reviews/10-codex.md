## Keyboard scrubbing resumes playback after each range edit
- where: site/src/live/guides/in-order.ts:214 (range change handler)
- scenario: Focus the slider during playback and use Home or the arrow keys to inspect an earlier part of the report → the native change event immediately releases the hold, so the next frames advance the report and pull the thumb forward while the slider still has focus. Keyboard and assistive-technology users should be able to inspect the chosen point and make a subsequent adjustment from it, as in the other scrubbing guide.
- evidence: read
- severity: medium
- fix: site/src/live/guides/in-order.ts
- size: line
- cause: keyboard change treated as scrub release
- confidence: sure

## Data loaded hides the recorded future when it cannot branch the tape
- where: site/src/live/guides/in-order.ts:142 (onLoad)
- scenario: Record a Data loaded press and let the shine play, then use the debug panel's hold to rewind before the press. Click the newly enabled Data loaded button while the debugger still holds the mix → the hold guards the recorded future, but onLoad immediately reduces the range maximum to the rewound time. The local slider loses access to the recorded interval even though the tape still contains it.
- evidence: read
- severity: medium
- fix: site/src/live/guides/in-order.ts
- size: function
- cause: range assumes an announcement always branches history
- confidence: sure

## Re-entering a card during a focus settle can reverse its fade
- where: site/src/live/guides/react-stage.tsx:185 (Card onPointerEnter)
- scenario: Hover a card, switch focus to another window, then move out of and back into the hit area of the still visible guide before its focus settle ends. On a browser delivering those pointer events to the inactive window, the leave marks the voice as departed, but the enter clears that mark and immediately rises the voice that the settle is fading. The settle has already added that handle to its set and will not fade it a second time. The loop can stop with the card still raised, although raises should return only when playback resumes.
- evidence: read
- severity: low
- fix: site/src/live/guides/react-stage.tsx
- size: function
- cause: pointer re-entry reverses the settle envelope
- confidence: likely

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 3 findings, files read: 5 -->
