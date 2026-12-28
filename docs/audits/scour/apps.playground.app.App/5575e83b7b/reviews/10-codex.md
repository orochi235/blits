## Track visibility resets on reload
- where: apps/playground/src/app/App.tsx:115 (App)
- scenario: Click Hide tracks and reload. The tracks reopen because useTracksOpen runs in App above the Lab it returns. Labkit's usePersistedState falls back to component state when its persistence context is absent, so this preference never reaches localStorage.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: persistence hook runs above provider
- confidence: sure

## Playback blur freezes the playground without settling the mixes
- where: apps/playground/src/app/App.tsx:71 (App)
- scenario: While a visible voice is active, move focus to another window and then return. The playback hook cancels the next frame immediately and rebases on focus, leaving the full and solo mixes at their current gain throughout. The demo guidance calls for a 400 ms mix gain fade on losing and regaining focus.
- evidence: read
- severity: low
- fix: apps/playground/src/app/usePlayback.ts
- size: function
- cause: focus handlers only stop and restart syncing
- confidence: sure

## Canceling a recording drag leaks its samples into the next take
- where: apps/playground/src/app/useTakes.ts:13 (useTakes)
- scenario: With playback and Record on, drag a level slider and press Escape before releasing it. The range sends a rollback input and a cancel, with no change callback. App forwards the rollback as another recording sample and provides no cancellation path. The next completed drag of that level commits both gestures and can overwrite existing automation across the gap between them.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx, apps/playground/src/app/Transport.tsx
- size: function
- cause: per-level take is cleared only on commit
- confidence: sure

## A recording drag drops every move after the score wraps
- where: apps/playground/src/app/App.tsx:73 (App)
- scenario: Leave the default Loop enabled and start a level drag shortly before the score ends. Keep dragging into the next lap and release near the start. App keeps the same take across the wrap. createTake rejects timestamps below the last sample, so the new lap's moves, including the released value, never reach the score.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/useTakes.ts, apps/playground/src/blits/moves.ts
- size: design
- cause: one strictly increasing take spans a wrapping clock
- confidence: sure

## The Inspector asks users to pick a subject that is already selected
- where: apps/playground/src/app/Inspector.tsx:19 (Inspector)
- scenario: Select a subject while its full-mix patch throws on the first probe, the failed-read path covered by the player tests. The snapshot has a picked index and no samples. The Inspector tells the user to click a subject to plot its channels, even though clicking the same subject again cannot change the selection or repair the read. It should report that the selected subject has no readable samples.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing selection and failed sampling share one message
- confidence: sure

## Inspector plot tooltips identify new voices by opaque IDs
- where: apps/playground/src/app/Inspector.tsx:64 (Inspector)
- scenario: Add two voices, give them distinct names and distinct scale curves, and hover each thin curve in the Inspector. ChannelPlot falls back to each series id when its label is absent, so the tooltips show voice-prefixed UUIDs that the editor never shows. The weight tooltips similarly show raw voice and group IDs. Both should identify the named editor items, as the Inspector's color strips already do.
- evidence: read
- severity: low
- fix:
- size: function
- cause: plot series omit their display labels
- confidence: sure

## Ordered color edits can outgrow the running player's frame buffers
- where: apps/playground/src/app/App.tsx:60 (App)
- scenario: On an unchanged stage, add five voices under the default color rule and then choose overlay in the fold rules. The Player survives because its memo depends only on subjects. Its frame buffers have room for four ordered layers per subject, but the rebuild compiles a five-layer color channel. The full and solo pulls fail their capacity checks and leave the stage on its old data, even though the new composition is valid.
- evidence: read
- severity: high
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: player allocates columns only at construction
- confidence: sure

## Files read

apps/playground/src/app/AnnouncedFields.tsx
apps/playground/src/app/App.module.css
apps/playground/src/app/App.tsx
apps/playground/src/app/CompositionControls.tsx
apps/playground/src/app/Inspector.tsx
apps/playground/src/app/freshVoice.ts
apps/playground/src/app/useTakes.ts
apps/playground/src/app/useTracksOpen.ts

<!-- done: 7 findings, files read: 8 -->
