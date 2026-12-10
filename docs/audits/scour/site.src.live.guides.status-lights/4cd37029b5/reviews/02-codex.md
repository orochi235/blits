## Branching the mix history can leave a query fetching forever
- where: site/src/live/guides/status-lights.ts:72 (fetchIt)
- scenario: Start a builds refetch, seek back to before that click while the refetch is pending, then click Fetch on inbox. The new mix calls cut off the old builds reply cue. The QueryClient keeps the outstanding builds promise, whose only completion was that cue's hit. Builds stays fetching and clicking its Fetch button again joins the same outstanding request.
- evidence: read
- severity: medium
- fix: site/src/live/guides/status-lights.ts
- size: design
- cause: a branchable reply cue owns completion of a query outside the tape
- confidence: sure

## The state text and light show different points in history after seeking
- where: site/src/live/guides/status-lights.ts:113 (query cache subscription)
- scenario: Let builds succeed, then scrub back in the panel to when it was still fetching. The mix restores the pending tint and busy pulse, while the state text still reads `success, idle` because it only changes on live query cache events. The text and the light should describe the same state when replaying the demo.
- evidence: read
- severity: medium
- fix: site/src/live/guides/status-lights.ts
- size: design
- cause: state text is written outside mix history
- confidence: sure

## The focused demo keeps drawing after all the lights have settled
- where: site/src/live/guides/status-lights.ts:154 (d.frame options)
- scenario: Leave the guide visible after all three startup requests finish and their effects settle. The demo still syncs, probes all three lights, and writes their styles on every animation frame. The guide describes a loop that sleeps while nothing changes, and the mix already accounts for pending booker hits when deciding whether it can sleep.
- evidence: read
- severity: low
- fix: site/src/live/guides/status-lights.ts
- size: line
- cause: frame loop disables inert sleep
- confidence: sure

## Seeking forward over a pending reply skips query completion
- where: site/src/live/guides/status-lights.ts:80 (fetchIt)
- scenario: While the initial builds query is fetching, use the watched mix's public seek API to land just beyond its scheduled reply. Forward seek advances past the reply and resets the booker's scan at the destination, so subsequent syncs never call the hit that resolves the query. The query remains fetching even though the demo clock has passed its reply time.
- evidence: read
- severity: medium
- fix: site/src/live/guides/status-lights.ts
- size: design
- cause: reply completion depends on crossing a booker hit during sync
- confidence: sure

## Files read

site/src/live/guides/status-lights.ts

<!-- done: 4 findings, files read: 1 -->
