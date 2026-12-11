## The query status text disagrees with the lights during replay
- where: site/src/live/guides/status-lights.ts:140 (demo setup)
- scenario: Let the initial inbox request succeed, then seek the mix back into its initial fetch in the debug panel. The tape restores the pending tint and busy pulse, but the text still says "success, idle" because only a live cache notification changes it. The text should describe the same state as the light, including for readers relying on it in place of color.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: text reads the live cache while lights read the tape
- confidence: sure

## Losing focus after a backward seek can fork the recorded playback
- where: site/src/live/guides/status-lights.ts:182 (demo setup)
- scenario: Seek back to a point with active voices, resume playback, then switch tabs before playback reaches the later recorded calls. The default loop settles the mix by calling fade on live handles, which writes to the tape and branches away from those later calls. The repository's loop contract calls for settle: false on a demo that seeks back, so it can resume the recorded playback.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: default blur settling mutates a replaying mix
- confidence: sure

## Offline simulation overwrites the shared TanStack Query online state
- where: site/src/live/guides/status-lights.ts:160 (Offline click handler)
- scenario: Mount two instances in the same document, click Offline in one, and start a fetch in the other. The second client's fetch pauses too because both clients consult the same onlineManager. Stopping the first instance also resets the manager to navigator.onLine, which can undo a later offline toggle made by the second instance. The pretend server's offline control should affect its own instance.
- evidence: read
- severity: low
- fix:
- size: design
- cause: instance-local control writes to a module-wide singleton
- confidence: sure

## Files read

site/src/live/guides/status-lights.ts

<!-- done: 3 findings, files read: 1 -->
