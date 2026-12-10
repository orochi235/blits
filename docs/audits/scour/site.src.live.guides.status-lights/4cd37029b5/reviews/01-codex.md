## Seeking past a pending reply leaves the query fetching indefinitely
- where: site/src/live/guides/status-lights.ts:72 (fetchIt)
- scenario: Click Fetch for builds, then seek the mix forward past the reply before it lands → the booker skips hits crossed by a seek, leaving the query promise pending even after playback resumes. Clicking Fetch again for the same row joins that unfinished fetch instead of starting a new one.
- evidence: read
- severity: medium
- size: design
- cause: pending requests depend on hits that a seek can skip
- confidence: sure

## Branching after a rewind can discard the only reply to a live request
- where: site/src/live/guides/status-lights.ts:75 (fetchIt)
- scenario: After the initial requests finish, fetch builds, seek back to before that click, and click Fetch for inbox while the mix is still behind the builds request → the new cue truncates the recorded future containing the builds reply, while the QueryClient still owns the pending builds promise. Builds should finish or be canceled so it can be fetched again.
- evidence: read
- severity: medium
- size: design
- cause: reply cues are rewindable while their pending requests are not
- confidence: sure

## Rewinding the lights leaves the row text showing a later query state
- where: site/src/live/guides/status-lights.ts:113 (query cache subscriber in demo setup)
- scenario: Let inbox finish, then seek back to the initial busy pulse → the light returns to the pending animation but its adjacent text still says success, idle. The displayed state and light should agree at the selected time.
- evidence: read
- severity: low
- size: design
- cause: status text updates only on live cache notifications
- confidence: sure

## The Offline button changes connectivity for unrelated query clients
- where: site/src/live/guides/status-lights.ts:131 (Offline click handler in demo setup)
- scenario: Mount two copies of the demo and toggle Offline in one → Fetch in the other also pauses. Stopping the first can take the second back online and resume its fetches. The pretend server's connectivity control should affect its own demo.
- evidence: read
- severity: medium
- size: design
- cause: simulation writes to the shared TanStack online manager
- confidence: sure

## Teardown overwrites connectivity changes made after the demo's last toggle
- where: site/src/live/guides/status-lights.ts:135 (client teardown in demo setup)
- scenario: Use Offline once, then let another consumer set the shared online manager to offline while the browser is online → stopping this demo forces the manager online and can resume that consumer's paused fetches. Teardown should leave the later connectivity decision in effect.
- evidence: read
- severity: low
- size: design
- cause: sticky override flag with unconditional browser-state reset
- confidence: sure

## The guide keeps redrawing after all lights have settled
- where: site/src/live/guides/status-lights.ts:154 (frame registration in demo setup)
- scenario: Open the guide and let all three fetches and their flashes finish → every focused animation frame still probes all three lights and writes their CSS variables, although the guide describes a loop that sleeps while nothing changes.
- evidence: read
- severity: low
- size: line
- cause: frame sleeping explicitly disabled
- confidence: sure

## The query's Fetch buttons have indistinguishable accessible names
- where: site/src/live/guides/status-lights.ts:97 (query row setup)
- scenario: Open a screen reader's list of buttons → jobs, inbox, and builds all appear as Fetch, with no programmatic association between each button and its adjacent query label. A user should be able to choose which query to fetch from the control's name.
- evidence: read
- severity: low
- size: line
- cause: query label is separate from the button's accessible name
- confidence: sure

## Files read

site/src/live/guides/status-lights.ts

<!-- done: 7 findings, files read: 1 -->
