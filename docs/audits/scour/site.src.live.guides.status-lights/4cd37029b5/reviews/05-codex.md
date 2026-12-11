## Discarding a reply from the tape fabricates a server result
- where: site/src/live/guides/status-lights.ts:68 (settleReplies)
- scenario: Start a Builds fetch, seek back to before its reply cue, and fetch Inbox to branch the tape. The discarded Builds handle reports done, so the demo writes a successful Builds result and flashes its light immediately (or reports a server error if Replies fail is pressed). The discarded request should be canceled without recording a server outcome.
- evidence: read
- severity: medium
- fix: site/src/live/guides/status-lights.test.ts
- size: design
- cause: discarded and completed replies share the same settlement path
- confidence: sure

## Seeking to the reply hit leaves the query fetching while playback is paused
- where: site/src/live/guides/status-lights.ts:95 (fetchIt)
- scenario: Start an Inbox fetch, pause playback, and seek to 700 ms after the reply cue starts. The booker resets its scan to the seek destination, so it skips the hit there. The 701 ms voice is still live, so settleReplies also skips it and the fetch stays pending until the clock advances again. The answer is due at 700 ms.
- evidence: read
- severity: low
- fix: site/src/live/guides/status-lights.test.ts
- size: function
- cause: hit and fallback completion have different deadlines
- confidence: sure

## The text status disagrees with the light during history playback
- where: site/src/live/guides/status-lights.ts:142 (demo setup)
- scenario: Let Jobs finish its first fetch and seek back into that fetch. The mix restores the pending tint and busy pulse, while the text still says success, idle because it only updates on live cache notifications. The accessible text should describe the state the light is showing.
- evidence: read
- severity: medium
- fix: site/src/live/guides/status-lights.test.ts
- size: design
- cause: live cache text paired with historical mix state
- confidence: sure

## Losing focus after a backward seek erases the remaining replay
- where: site/src/live/guides/status-lights.ts:182 (demo setup)
- scenario: Complete a fetch, seek back into its busy interval, resume playback, then switch tabs before the recorded result. The default focus settle fades the live voices and records those writes at the rewind point, cutting off the future tint change and flash. This guide supports seeking back and needs to preserve the recorded future across blur.
- evidence: read
- severity: medium
- fix: site/src/live/guides/status-lights.test.ts
- size: line
- cause: focus settling writes to a rewound tape
- confidence: sure

## The Offline control changes connectivity outside its own demo
- where: site/src/live/guides/status-lights.ts:158 (demo setup)
- scenario: Mount the exported demo in two Live figures, click Offline in the first, and fetch in the second. The second demo also queues its fetch because both use the global online manager. Unmounting the first figure then resets the shared manager to navigator.onLine and can release the second figure's queue. Each control and cleanup should affect only its own pretend server.
- evidence: read
- severity: low
- fix: site/src/live/guides/status-lights.test.ts
- size: design
- cause: singleton connectivity used for a local simulation
- confidence: sure

## Files read
site/src/live/guides/status-lights.ts

<!-- done: 5 findings, files read: 1 -->
