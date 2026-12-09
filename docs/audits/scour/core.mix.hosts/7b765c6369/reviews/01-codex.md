## A patch can cancel its mix's booker during a read
- where: src/engine/mix/hosts.ts:76 (book)
- scenario: Start a booker that has scheduled an upcoming hit and keep the returned `Booker` in a closure. When an active `fn` patch calls `booker.cancel()` during `mix.probe(subject)`, it retracts the scheduled hit, invokes the host's cancellation callback and removes the booker from the mix. A same-mix write inside the patch should throw before any of those effects, as `mix.book()` already does.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: returned booker bypasses the read guard
- confidence: sure

## Canceling the last booker can leave retired voices on the mix permanently
- where: src/engine/mix/hosts.ts:71 (book, unhook)
- scenario: On a mix without history, let a cue with hits finish on a sync where the outside clock callback throws, for example because its audio driver has just been disposed. The move prunes the voice into `mix.unbooked` before booking starts. The throw leaves that array uncleared. Cancel the booker and drop the mix from its transport during teardown. Cancel only unhooks the booker, and drop has no booker left to reset the retirement list. A retained reference to the dropped mix therefore retains those finished voices and their records indefinitely. Unhooking the last booker should release the list, which has no remaining consumer.
- evidence: read
- severity: low
- size: line
- cause: last-booker teardown leaves the retired-hit queue intact
- confidence: sure

## Files read
src/engine/mix/hosts.ts
src/engine/mix/refuse.ts

<!-- done: 2 findings, files read: 2 -->
