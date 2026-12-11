## Cue a trip can stack trips while the debug panel holds playback
- where: site/src/live/guides/frame-loop.ts:108 (show)
- scenario: Pause the mix with the debug panel halfway through a trip. The stationary mix becomes inert, so the demo says asleep and enables Cue a trip even though the original trip still exists. Click it and resume in the panel. The two voices write to the same sum channel and their displacements add, so the bar can travel past the end of its lane instead of making one trip.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the cue gate treats inert as proof the previous trip ended
- confidence: sure

## Data loaded cuts the scrub range even when the debug hold preserves the recorded future
- where: site/src/live/guides/in-order.ts:145 (onLoad)
- scenario: Press Data loaded and let the badge shine, then hold the mix in the debug panel and seek before the announcement. Press Data loaded again. The direct announcement happens under the hold's tape guard, which suppresses its record while a future exists, but onLoad resets the slider maximum to the rewound time as if the old announcement and future had been replaced. The slider can no longer reach the retained future, and the new announcement can disappear on a subsequent seek because it was never recorded.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the host edit bypasses the debug hold queue but the UI assumes it committed a branch
- confidence: sure

## Branching during a recorded focus fade turns breathing off
- where: site/src/live/guides/react-stage.tsx:279 (BreatheSwitch)
- scenario: With breathing on, blur the window long enough to record part of its settle fade, then focus it so breathing rises. Seek into the recorded fade and click a card before playback reaches the recorded rise. The seek listener treats the focus fade as a user stop and unmounts Breathe. The lift cue cuts off the future rise, so breathing dies on the new branch even though the reader never pressed Stop breathing.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: a fading voice encodes both a temporary focus settle and the switch's persistent off state
- confidence: sure

## Reentering a card in an unfocused window can defeat its settle fade
- where: site/src/live/guides/react-stage.tsx:193 (Card)
- scenario: Hover a card and switch keyboard focus to another application while keeping the browser visible. While the browser is still unfocused and its settle fade is running, move the pointer out of the card and back in without clicking. The pointer-enter handler rises the same fading hover handle. The settle routine has already marked that handle as faded and skips it on subsequent frames, so the hover can stay raised while the demo is out of focus.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer entry reverses the active focus fade
- confidence: likely

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
<!-- done: 4 findings, files read: 5 -->
