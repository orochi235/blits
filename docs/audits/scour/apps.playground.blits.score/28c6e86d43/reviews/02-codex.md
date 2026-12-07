## A voice anchored to end at its start is drawn as a skipped span child
- where: apps/playground/src/blits/clip.ts:242 (placeFrom)
- scenario: Cue an ordinary 1 s voice at 500 ms and set its end anchor to 500 ms with no fade. Blits places both marks at 500 ms, so the voice plays only an instant. The score shows a skipped outline lasting 1 s, even though there is no span or fit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: coincident start and end marks used as proof of a fit skip
- confidence: sure

## A reverse child whose interval falls before its owner opens is placed outside the owner
- where: apps/playground/src/blits/clip.ts:191 (entryOf)
- scenario: A reversed group starts at score time 1000 ms with its clock at 500 ms and rate −1. A forward 100 ms child cued at group time 1000 ms maps to a reverse cue at score time 500 ms. It never plays after the group opens. The lower bound is clamped to 1000 ms, then overwritten with the earlier interval end, so the score still places the child at 500 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: empty interval moved back outside the owner window
- confidence: sure

## A plain-name anchor links to the first duplicate even when blits chose the last
- where: apps/playground/src/blits/score.ts:135 (clipsOf)
- scenario: Cue root siblings A and B both named intro at different times, with B cued second. Anchor C with {with: "intro"}. Blits defaults to the last cue and starts C with B, while the score draws the link to A.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first array match used in place of the engine's last-cue resolver
- confidence: sure

## Anchor links for a voice's in and out marks attach to its start and end
- where: apps/playground/src/blits/score.ts:138 (clipsOf)
- scenario: Give B a 200 ms fade-in and anchor its in mark to A's start at 1000 ms. B starts at 800 ms and is fully in at 1000 ms. The link originates at 800 ms, so the score points to the wrong mark on B. The same loss occurs with out anchors and in joinedLinks.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/link.ts, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: source placement slot collapsed to an edge without preserving its mark
- confidence: sure

## A start anchor to a reverse child points to its visual entry instead of its start mark
- where: apps/playground/src/blits/clip.ts:238 (placeFrom)
- scenario: A group starts at 50 ms with seek 700 and rate −1. Its forward 400 ms child starts at group time 100. The child's start mark is at score time 650 ms and its bar enters at 250 ms. An anchor to the child's start uses 650 ms, but the score routes the link to 250 ms because placement overwrites the start and discards the mark.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts, apps/playground/src/widgets/ScoreLanes/link.ts
- size: function
- cause: one field used for the visual interval and the engine start mark
- confidence: sure

## A backwards voice draws its freeze hatch on the wrong side
- where: apps/playground/src/blits/clip.ts:158 (clipOf)
- scenario: Cue a finite voice at 500 ms with rate −1 and freeze set to before. It reaches local zero at the right edge of its pass and holds that first frame afterwards. The score hatches to the left of the pass instead, and omits the hatch where the voice actually freezes.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx, apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: local freeze sides treated as score-time sides regardless of direction
- confidence: sure

## A nested span's header uses the saved seek after its parent's fit resets it
- where: apps/playground/src/blits/scoreHeaders.ts:54 (headerOf)
- scenario: Place a child span with a saved seek of 200 ms, a budget of 500 ms, and a hit at 300 ms under a parent span. When the parent lays out its unstarted child it resets the child's clock to zero. At unit rate the header puts the budget and hit 200 ms early because it calculates both from the saved seek.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: header reads the saved clock origin instead of the fitted origin
- confidence: sure

## Dragging a reverse child off its owner's opening leaves the clip pinned there
- where: apps/playground/src/blits/score.ts:277 (startOf)
- scenario: An owner starts at score time 100 ms with seek 600 and rate −1. Its forward 400 ms child starts at local time 300. The child's unclipped entry would be at score time 0, so it is drawn at 100. Drag it to 110 and the edit changes the child's local start to 290, leaving its displayed entry at 100. A local start of 190 would place it at 110.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: drag delta applied to the clipped visual start as though it were the clock origin
- confidence: sure

## The score shows a playing clip while its start anchor is unresolved
- where: apps/playground/src/blits/score.ts:122 (clipsOf)
- scenario: Set a voice's start anchor to an announced cue that has yet to be supplied. The build keeps the voice pending and has no start mark. The score leaves the normal playing bar at the model's fallback start, with its hits and passes, even though the engine has no scheduled time for it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unplaced compiled voice rendered with the same fallback as an uncompiled score
- confidence: sure

## No hatch silently leaves an inherited hatch enabled
- where: apps/playground/src/blits/score.ts:245 (edited)
- scenario: A group freezes after and a child inherits it. The clip shows an after hatch and offers No hatch. Choosing it leaves the hatch in place because the child's own freeze is already absent, which means inherit. The menu should distinguish an inherited value from a setting it can turn off.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
- size: function
- cause: hatch menu displays the effective value but edits the optional override
- confidence: sure

## Files read
apps/playground/src/blits/clip.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 10 findings, files read: 5 -->
