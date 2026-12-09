## Overlapping output columns corrupt the poses saved for retargeting
- where: src/engine/lanes/pull/trail.ts:92 (Trail.record)
- scenario: Pull one subject whose x is 2 and y is 7 with the same Float64Array supplied for both columns. The row-major path writes x then y, leaving 7 in the shared cell. The trail copies that cell for both channels and a first from-current retarget of x starts at 7 instead of the folded x of 2.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: design
- cause: pose history reconstructed from aliased destinations
- confidence: sure

## Distinct pulls accumulate without a bound while the mix clock is stopped
- where: src/engine/lanes/pull/trail.ts:47 (Trail.record)
- scenario: Pause a live mix and use pull to render one visible slice at a time as a user scrolls through a list. Every distinct subject list at the paused mix time appends a record with a copy of its subjects and columns. Revisiting a subject in another slice keeps all its older rows too, although only the latest value per subject and channel at that time can ever be read. Repeatedly pulling new slices keeps growing the store until the mix clock moves twice.
- evidence: read
- severity: medium
- size: design
- cause: retention keyed by whole batch rather than live samples
- confidence: sure

## A non-enumerable output column on the destination itself is skipped
- where: src/engine/lanes/pull/layout.ts:40 (columnsOf)
- scenario: Put a public Float64Array field on a typed column holder and make the initialized field non-enumerable using Object.defineProperty, as with a hidden backing buffer. Passing the holder to pull leaves that column untouched and skips its capacity check. Defining the same property on the class prototype works because the prototype pass checks ownership regardless of enumerability.
- evidence: read
- severity: low
- size: line
- cause: own and inherited columns use different property discovery
- confidence: sure

## Pull rejects ordinary tuples from rest-less array channels that probe reads
- where: src/engine/lanes/pull/layout.ts:60 (columnsOf)
- scenario: Use the three-number stops on a last<number[]>() channel from test/alias.test.ts and pass pull a three-element destination for one subject. The channel has no rest or registered width, so the layout picks one axis and writeValue throws on [4, 5, 6]. The public Columns type and pull contract accept this numeric array channel, and probe returns the triple.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/types/mix.ts
- size: design
- cause: missing width contract for rest-less numeric arrays
- confidence: sure

## Pull history turns a one-element rest-less array into a scalar
- where: src/engine/lanes/pull/layout.ts:70 (columnsOf)
- scenario: Cue a last<[number]>() channel with a [4] stop, then pull that column. The write accepts [4] at width one, but the layout records array=false because last has neither a rest nor vec metadata. poseIn consequently gives a first from-current retarget the number 4, where a channel lerp such as ([a], [b], u) => [a + (b - a) * u] requires the tuple [4].
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/engine/lanes/pull/trail.ts
- size: design
- cause: value shape inferred exclusively from the channel rest and vec metadata
- confidence: sure

## At-rest can disagree with the pose a pull just returned
- where: src/engine/lanes/pull/pull.ts:310 (readAll)
- scenario: Adapt the host-weight case in test/rest.test.ts by replacing its probe at time 50 with pull([part], { crawl }). Initialize atRest at time 0, set the host weight to 1 for the pull at time 50, then set the host field to 0 without another sync. The column holds the active pose, but atRest refolds and answers for the zero-weight pose. In the probe case it answers false for the pose just read.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/columns.ts
- size: design
- cause: bulk reads omit the rest stamp that probe writes
- confidence: sure

## Pulls of other subjects erase both samples needed for a subject's first retarget
- where: src/engine/lanes/pull/trail.ts:49 (Trail.record)
- scenario: Read a moving subject A at times 0 and 16, hide it while still pulling visible B at 32 and 48, then stop A's old voice and cue a from-current voice before showing A again. Both trail frames have been recycled, so A starts from the fallback fold or rest with no measured exit speed. A host using probe with no out keeps A's last two poses across the same sequence.
- evidence: read
- severity: medium
- size: design
- cause: history rotates by global pull time instead of subject sample time
- confidence: sure

## A newer pull loses to an older probe at the same mix time
- where: src/engine/lanes/pull/pull.ts:175 (pullBatch)
- scenario: At one mix time, probe A without out while a host-weighted voice gives x=2. Change the host weight and pull A again, obtaining x=7. Stop the old voice and cue a first from-current voice. The pull saved 7 only in the trail, while samplesOf in contribution.ts takes the probe sample first and drops all other samples at its timestamp. The retarget starts at 2 although 7 was read last.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts, src/engine/fold/contribution.ts
- size: design
- cause: same-time sample precedence ignores read order
- confidence: sure

## Files read

src/engine/lanes/pull/columns.ts
src/engine/lanes/pull/layout.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 8 findings, files read: 4 -->
