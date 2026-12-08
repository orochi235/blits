## Enabling solos duplicates named announcements in the full mix
- where: apps/playground/src/blits/compile.ts:92 (compile)
- scenario: Announce beat on a named score and compile with solos enabled. The full mix's marks and event booker see the original beat plus one copy per solo, even though the solo copies should stay private. The transport's mark listing exposes every named announcement to each member regardless of the renamed score.
- evidence: read
- severity: medium
- fix: src/engine/marks/listed.ts, src/engine/time/transport/announce.ts
- size: design
- cause: renaming scopes score queries but does not scope mark listing or booking
- confidence: sure

## A generated solo score can reuse an authored score
- where: apps/playground/src/blits/compile.ts:136 (soloScoresOf)
- scenario: Use both beat and beat · solo v1 as score names in a composition with voice id v1. Compiling its solos puts the solo copy of beat on the full mix's beat · solo v1 score. Queries on that score can now resolve against the other mix, defeating the isolation the rewrite is meant to provide.
- evidence: read
- severity: low
- size: function
- cause: generated score names are not checked against authored names
- confidence: sure

## Read-only compiles still announce themselves to debug panel listeners
- where: apps/playground/src/blits/compile.ts:85 (compile)
- scenario: With the debug panel subscribed, open a flow outline or render a score that compiles with listed: false. Each mix still emits a registry add event while it is being constructed, then a gone event when compile closes it. A subscriber can see and act on a temporary mix that the option promises to keep off the panel.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/types/mix.ts
- size: design
- cause: registration is unconditional and suppression happens after construction
- confidence: sure

## Fitted nested spans use the authored seek to place their budget and hits
- where: apps/playground/src/blits/scoreHeaders.ts:54 (headerOf)
- scenario: Put a span with a 500 ms budget, a hit at 200 ms and seek set to 100 ms inside another span. When the parent lays out the pending inner span, the fitter sets its start reading to zero. At effective rate 1, the score puts the budget and hit 400 ms and 100 ms after the inner span starts, while its fitted clock reaches them at 500 ms and 200 ms.
- evidence: read
- severity: medium
- size: function
- cause: the header uses authored seek after fitting replaces the clock origin
- confidence: sure

## An outer owner masks an inner group's fade when both end together
- where: apps/playground/src/blits/scoreHeaders.ts:82 (cutUnder)
- scenario: Put a freezing child clip inside a group that fades out from 800 to 1000 ms. Make that group the last child of an owner with no separate fade. The outer owner ends at 1000 ms too. Since its header comes first, the child clip is drawn with a hard cut at 1000 ms even though the inner group fades it from 800 ms.
- evidence: read
- severity: medium
- size: line
- cause: equal end times keep the first header regardless of fade length
- confidence: sure

## A group header misdraws a fade-in interrupted by a fade-out
- where: apps/playground/src/blits/scoreHeaders.ts:39 (headerOf)
- scenario: Give a group starting at 0 a linear 1000 ms fade-in and anchor its 400 ms fade-out to begin at 400 ms. The engine leaves the in mark absent and fades from the weight reached at 400 ms. The header falls back to the 1000 ms fade-in and draws intersecting ramps that keep rising after 400 ms.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: the header has no representation for the weight where a fade reverses
- confidence: sure

## Authored announcements follow host time when playback speed changes
- where: apps/playground/src/blits/compile.ts:92 (compile)
- scenario: Place an announced beat at 1000 ms and anchor a voice to it. Play at 2× from time zero. The compiler passes 1000 as a host timestamp, so the beat occurs around score time 2000 ms while the score still draws it at 1000 ms. An anchor that resolves from the announcement under that pace reads the shifted score time as well.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts, apps/playground/src/blits/composition.ts
- size: design
- cause: a composition timestamp is passed to a host-timestamp API
- confidence: sure

## Files read

apps/playground/src/blits/compile.ts
apps/playground/src/blits/events.ts
apps/playground/src/blits/outline.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/scoreHeaders.ts
apps/playground/src/blits/stage.ts

<!-- done: 7 findings, files read: 6 -->
