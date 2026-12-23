## A mix can promise callbacks a host that construction never supplied
- where: src/types/mix.ts:42 (MixOptions.host)
- scenario: Construct `mix<string, { x: number }, { gain: number }>(kit({ x: sum() }))`, then cue a matching function patch that returns `{ x: setting.host.gain }` without a `reads` declaration. Both calls typecheck. After sync, probing throws on the property access because cue passes the absent host through. Construction should require a host for a mix with a defined host type.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: an optional constructor field backs a required callback value
- confidence: sure

## Transport.history permits replacing a store the transport has already bound
- where: src/types/transport.ts:106 (Transport.history)
- scenario: Create a transport with a history store and tape, and, after narrowing `clock.history`, assign a new store to `clock.history.store`. The public property now reports the replacement store, but paging and prepare continue using the original store captured by the constructor's Pager. Expose the construction settings as read-only and retain a snapshot so edits to the original options cannot create the same mismatch.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: mutable settings alias with construction-time store binding
- confidence: sure

## Files read

src/types/mix.ts
src/types/transport.ts
<!-- done: 2 findings, files read: 2 -->
