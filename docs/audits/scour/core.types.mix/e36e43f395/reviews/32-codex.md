## touch accepts an absent lookup result as a subject on a mix that has no undefined subject
- where: src/types/mix.ts:743 (Mix.touch)
- scenario: A host using the documented table-backed patch calls `m.touch(subjectsById.get(id))` on a `Mix<Subject, Pose>` after refreshing its table. When the ID lookup misses, the optional parameter accepts the result, but the call invalidates only the undefined subject and the next probe of an actual subject can return the old value. Omitting the argument invalidates all subjects. A zero-argument overload and a one-argument overload taking `I` would preserve the intentional distinction for mixes whose subject type includes undefined and require other callers to handle the miss.
- evidence: read
- severity: low
- fix:
- size: design
- cause: optional parameter hides the distinction between no argument and an explicit subject
- confidence: sure

## The listed option promises to skip default history even when the mix inherits it from a transport
- where: src/types/mix.ts:36 (MixOptions.listed)
- scenario: Set a registry history default, create a transport with no explicit history, then attach a mix with `listed: false`. The mix stays off the registry but still retains history, since the transport captured the default at creation and supplies all member history. A caller relying on the option to avoid recording or retention still pays for it. Document that skipping the default applies to standalone mixes.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the option description omits inherited transport history
- confidence: sure

## Columns lets one branch of a union pose make a mixed-layout key eligible for pull
- where: src/types/mix.ts:224 (Columns)
- scenario: Define `type Pose = { value?: number } | { value?: string }` and make a `Mix<string, Pose>` with a `last<string>()` channel for `value`. The mapped type distributes over the union, so its numeric branch admits `{ value: new Float64Array(1) }`. After a patch supplies the string `'idle'`, a general-path pull throws in `writeValue`. The public eligibility rule should inspect the full value type at the key and exclude that column.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the mapped type filters each pose variant independently
- confidence: likely

## The mean-channel gain guarantee omits patches whose output reads the scaled weight
- where: src/types/mix.ts:400 (Mix.gain)
- scenario: Cue a function patch returning `{ x: setting.weight }` at full weight into a numeric mean channel. After a probe returns 1, set gain to 0.5 and probe again. The patch reads 0.5 and the mean of one contribution gives that value, although the documentation says the mean holds until gain reaches zero. The guarantee applies when only the merge weights change.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the documentation assumes gain cannot change the contributions themselves
- confidence: sure

## The placement contract promises immediate reuse of indices that history still reserves
- where: src/types/mix.ts:755 (Mix.plot)
- scenario: Plot a subject into a two-element XY buffer on a mix with retained history and a tape. After syncing, drop the subject and place its replacement before the drop ages out. The old index is parked for recovery, so the replacement receives index 1 and `put` throws because the given array has no row there. The placement documentation should explain that a dropped index remains unavailable while history reserves it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the public placement description omits history's index reservation
- confidence: sure

## The around contract promises an implicit bound even on a different mix
- where: src/types/mix.ts:779 (Mix.around)
- scenario: Plot a dot at the ball's center on a source mix and outside the ball on a receiver, then cue a receiver voice weighted by `source.around(ball)`. The cross-mix test shows that it contributes by the source's positions and the receiver has zero bounds. The documentation promises the equivalent of a receiver `within` bound, which would exclude that dot.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the bound description omits the same-mix condition
- confidence: sure

## The around contract hardcodes a peak of one even for custom falloffs
- where: src/types/mix.ts:774 (Mix.around)
- scenario: Choose `{ ease: { linear: [0, 0.5] } }` for a spotlight capped at half strength and plot a subject at the center of its positive-radius ball. The signal samples `ease(1)` and returns 0.5. The documentation specifies a weight of 1 there and only explicitly says to use `ease(1)` for radius zero.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the center value for the default easing is presented as universal
- confidence: sure

## Files read

src/types/mix.ts

<!-- done: 7 findings, files read: 1 -->
