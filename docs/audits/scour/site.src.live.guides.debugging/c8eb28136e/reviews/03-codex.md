## The panel button stays enabled after the debug panel mounts
- where: site/src/live/guides/debugging.ts:129 (panelOn)
- scenario: Open the guide with ?panel=on or click Open the debug panel and let the page reload → the panel mounts directly under document.documentElement, so the body-only query never sees it and the body observer misses the mount. The button still offers to open it and clicking it reloads again instead of showing that the panel is on.
- evidence: read
- severity: medium
- size: function
- cause: panel lookup and observer use the wrong parent
- confidence: sure

## Demo controls make unrecorded changes while the debugger holds a rewound mix
- where: site/src/live/guides/scrubbing.ts:70 (dot click handler)
- scenario: Make a hop, pause the mix in the debug panel, seek back before that hop, then click another dot. The slider is disabled during the hold, but the dot still calls cue. The hold suppresses tape recording while a future call exists, so the new hop can enter the current mix without a tape entry and disappear when the panel seeks away and replays. The debugging guide's Hop and idle controls likewise stay active and can make unrecorded changes after a panel rewind. The controls should be unavailable during the hold or route their changes through the engine's hold-aware call mechanism.
- evidence: read
- severity: medium
- fix: site/src/live/guides/debugging.ts
- size: function
- cause: direct cue and fade calls bypass hold-aware dispatch
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/scrubbing.ts

<!-- done: 2 findings, files read: 2 -->
