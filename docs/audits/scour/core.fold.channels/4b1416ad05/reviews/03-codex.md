## Standalone fold types an absent replacement channel as present

- where: src/engine/fold/stack.ts:18 (fold)
- scenario: Create `kit<{ label: string }>({ label: last<string>() })` and call `fold(channels, []).label.toUpperCase()`. The call typechecks and throws because no delta supplied a label. The API should require an optional pose field for a rest-less channel or make the result account for its absence.
- evidence: read
- severity: medium
- fix: src/types/channel.ts
- size: design
- cause: the kit type erases whether a channel has a rest
- confidence: sure

## A same-time owner weight refresh loses the frame's catch-up gap

- where: src/engine/fold/weigh.ts:181 (ownerBase)
- scenario: Give an owner a weight signal that returns 1 when `setting.dt > 0` and 0 otherwise. Probe its child at time 0, advance to 10 ms and probe again, then call `mix.touch(subject)` and re-probe without syncing. The second 10 ms probe silences the child because the refresh clears `probed` and primes against the `stepped = 10` saved by the first 10 ms read. The equivalent signal on an ordinary voice retains the 10 ms gap on both probes.
- evidence: read
- severity: medium
- fix: src/engine/subject/subject.ts
- size: function
- cause: owner priming overwrites the catch-up origin after its first read
- confidence: sure

## A cached in-place lerp keeps using a replaced channel callback

- where: src/engine/fold/channels.ts:38 (lerpInto)
- scenario: Create `inner = vec(2, sum())` and `outer = vec([inner, sum()])`. Save `inner.lerp`, then replace it with a callback that passes `u * u` to the saved lerp. At weight 0.5, `outer.lerp([0, 0, 0], [8, 8, 8], 0.5)` still gives `[4, 4, 4]` instead of `[2, 2, 4]`. The wide vector caches the in-place function from `lerpInto` at construction, so the guard in `lerpInto` never rechecks the member when the function runs. The mix also caches this result at construction for role interpolation.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vecwide.ts, src/engine/fold/roles/role.ts, src/engine/mix/mixer.ts
- size: function
- cause: cached arithmetic is only checked at lookup
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/stack.ts
src/engine/fold/weigh.ts

<!-- done: 3 findings, files read: 3 -->
