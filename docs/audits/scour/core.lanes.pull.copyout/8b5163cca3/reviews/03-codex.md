## Copying an absent replacement channel into a reused pose reveals an inherited value
- where: src/engine/lanes/pull/copyout.ts:58 (copier), src/engine/lanes/pull/copyout.ts:92 (loop)
- scenario: Use a stock rest-less color channel named `tint` and an output object made with `Object.create({ tint: defaultTint })`. Probe a subject with an active tint contribution, then reuse the output for a prepared subject without one while the tint channel remains laned. Copyout deletes the own tint and exposes `defaultTint` to ordinary property reads. The general fold masks the inherited value with an own `undefined`, so the same subject reads as having no tint.
- evidence: read
- severity: low
- size: function
- cause: lane deletion omits the general fold's inherited-value masking
- confidence: sure

## Lane copyout skips an array channel's custom rest copier
- where: src/engine/lanes/pull/copyout.ts:38 (filled)
- scenario: Use the documented `Channel.copy` hook on `vec(2, sum())` to register each fresh array in a WeakMap, as in the customized-vector test in `test/engine/fold/channels.test.ts`, and retain the stock fold. Add the channel to a mix and cue eligible vector keys. On the general path the probe array is registered by the hook. On the lane path the channel still qualifies because its stock arithmetic is intact, but copyout replaces the pose array with a spread of the rest, so the returned array is missing its registration.
- evidence: read
- severity: low
- size: function
- cause: fresh lane output bypasses the channel's rest-copy hook
- confidence: sure

## Files read
src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/written.ts
<!-- done: 2 findings, files read: 2 -->
