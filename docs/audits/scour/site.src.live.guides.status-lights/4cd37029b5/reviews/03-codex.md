## Branching before an outstanding request leaves Fetch waiting indefinitely
- where: site/src/live/guides/status-lights.ts:80 (fetchIt)
- scenario: After the initial queries finish, click Fetch for builds, seek the mix back to just before that click using `mix.seek` as the guide's test does, then click Fetch for inbox before playback reaches the builds request. The inbox cue branches the tape and discards the builds reply, while the builds query still holds its unresolved promise. Its Fetch button joins that promise indefinitely. The discarded request should be canceled or rescheduled.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: a seekable hit is the only way to settle the live request
- confidence: sure

## Idle status lights keep rewriting their styles every frame
- where: site/src/live/guides/status-lights.ts:154 (demo setup)
- scenario: Leave the guide visible and focused after all three successful replies and their flashes finish. The loop still syncs, probes three lights, and makes nine CSS property writes every frame even after the mix is inert. The status-lights guide advertises a loop that sleeps when nothing changes, and pending booked replies already keep the mix awake.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the frame loop disables its inert sleep check
- confidence: sure

## Seeking back makes the light and its status text disagree
- where: site/src/live/guides/status-lights.ts:113 (demo setup)
- scenario: Let the inbox request succeed, then pause and scrub back to a point while it was fetching. The mix restores the busy light, but the row still reads `success, idle` because the query cache sends no update on seek. The text should describe the state the light displays.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: status text reads live query state while the light reads mix history
- confidence: sure

## Files read

site/src/live/guides/status-lights.ts

<!-- done: 3 findings, files read: 1 -->
