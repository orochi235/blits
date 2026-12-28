## Raising a card enlarges its hover area above its resting bounds
- where: site/src/live/examples/glow.ts:75 (paint)
- scenario: Hover a card until it rises, then move the pointer four pixels above the card's original top edge. The transformed face still receives pointer events there and cardAt accepts any descendant of the wrapper, so the card stays raised outside its intended fixed hit area. The card should start settling as soon as the pointer leaves the wrapper's original bounds.
- evidence: read
- severity: low
- fix: site/src/styles/examples.css
- size: line
- cause: transformed face participates in hit testing
- confidence: sure

## A touch that starts in the stage padding cannot activate cards on entry
- where: site/src/live/examples/glow.ts:58 (capture registration)
- scenario: On a touch screen, start a horizontal drag in the empty stage padding beside the playback controls, then drag into a card. The stage takes implicit pointer capture. Its capture event never passes through the demo root, so the handler cannot release it. The card gets no pointerover until capture ends, even though the finger is over it. The demo should track this drag when it reaches the card, as it does for a drag that starts in the card row.
- evidence: read
- severity: low
- fix: site/src/components/Live.tsx
- size: function
- cause: capture released only inside the output subtree
- confidence: sure

## Files read
site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/reveal.ts

<!-- done: 2 findings, files read: 4 -->
