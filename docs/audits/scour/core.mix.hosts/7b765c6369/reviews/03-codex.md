## A patch can cancel a live booker during a mix read
- where: src/engine/mix/hosts.ts:74 (book)
- scenario: Create a booker, then have a live patch call its captured booker's cancel() during probe. Cancellation removes the booker and calls any pending take cancellation callbacks while the mix is still being read. The mix's read contract requires rejecting the mutation before cancellation changes anything.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: design
- cause: booker cancellation bypasses the read guard
- confidence: sure

## Seeking an owner leaves its weight signal's kept state in place and reports exact
- where: src/engine/mix/hosts.ts:216 (seekDoubt)
- scenario: Give an owner a weight signal that uses setting.keep to count reads per subject. Probe a child for several frames, seek the owner back to elapsed 0 with the default rebuild, then probe again. The owner's signal continues from the old counter and seek reports exact when the children are stateless. The default seek is documented to rebuild kept state.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts
- size: design
- cause: owner weight records bypass kept-state detection and rebuild
- confidence: sure

## Lane weight signals can keep state without saving its first history snapshot
- where: src/engine/mix/hosts.ts:142 (laneHost.signal)
- scenario: In a mix with lanes and history, run a keys voice whose time-driven weight signal starts calling setting.keep after its first frame. Probe through that transition on the lane, then continue until its state changes on the general path. Seeking back to the transition has no snapshot of the new state. The lane's keys path never invokes the patch-call history hook, so the first later general read can become the record's first snapshot and restoring the transition can discard the record.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: history hook covers patch calls but misses lane signal state
- confidence: likely

## A booker schedules child hits after a parent's known fade end
- where: src/engine/mix/hosts.ts:69 (book)
- scenario: Give a child of a plain owner a 1,000 ms pass and a hit at 200 ms. At mix time 0 fade the owner out over 100 ms, then sync at 10 ms with a 250 ms booking window. The adapter reports the child's own end, so the booker hands over the hit at 200 ms even though retirement of the owner ends the child at 100 ms. If the next sync comes after 200 ms, the outside clock can already have played the hit before the booker notices retirement.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: booking cutoff ignores ancestor retirement
- confidence: sure

## Files read

src/engine/mix/hosts.ts
src/engine/mix/refuse.ts

<!-- done: 4 findings, files read: 2 -->
