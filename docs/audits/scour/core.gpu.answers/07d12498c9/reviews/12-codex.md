## A motion change for one subject can ask another subject's target before it is read
- where: src/gpu/met.ts:77 (Met constructor, delay hook)
- scenario: Fold an open-ended GPU motion voice targeting A and B, then call `mix.drop(B)` while both rows remain registered. Before drawing again, apply an untimed motion change to A. `frameOf` asks the GPU for A's standing delay, but `Met.delay` rebuilds the entire answer with `Answers.of`, asking B's target as a side effect of the change to A. A target that reads the scene can capture the state before that change, and a target that throws for B interrupts the change to A. The standing meeting for A already determines its delay, and B should be asked on its own next read.
- evidence: read
- severity: medium
- fix: src/gpu/answers.ts
- size: function
- cause: per-subject meeting lookup rebuilds speculative answers for the registration
- confidence: sure

## A CPU probe immediately after a seek can replace the restored GPU target answer
- where: src/gpu/answers.ts:171 (Answers.back)
- scenario: On a taped mix, fold a GPU-only voice targeting a registered cell while the callback accepts it. Advance, change the host flag so the callback would now reject, and seek back to the accepted frame. Probe the cell in an onSeek listener before calling the GPU side's channel method. The seek detaches the CPU hook, then restores the accepted value only in the GPU table's standing store. With no CPU record and no hook, the probe asks the target again and rejects the cell. The subsequent fold gives that new CPU meeting priority over the restored answer. The probe should see the acceptance that stood at the sought frame.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: restored standing answers are unavailable to CPU hooks until another GPU fold
- confidence: sure

## Re-registering a cell masks its restored GPU meeting until another draw
- where: src/gpu/met.ts:111 (Met.back)
- scenario: Fold a spring for A, keep that tape frame, unregister A for later frames, then register it again and fold. Seek to the original frame and issue an untimed spring change for A before drawing again. The old voice meeting is rewound, but the new registration's joined fold still masks it, so frameOf returns no subject time and the motion change uses the path for an unmet subject. A was registered and met at the restored frame, and the current registration contains it.
- evidence: read
- severity: medium
- size: design
- cause: registration fences use fold order without rewindable intervals
- confidence: sure

## Hosted callbacks continue sampling the superseded list after a relist
- where: src/gpu/hosted.ts:165 (Hosted.values)
- scenario: During a compiling shader's hosted fallback, let the first old row's at callback replace the registration once. Give the old second row a callback branch that relists again if it is ever sampled. Hosted.values still calls that old second row before dispatch checks the registration, so the abandoned row can replace the intended list. Relisting also clears the shared setting's host, so the old second row can receive an undefined host. The obsolete fallback should stop invoking callbacks when the first row replaces its registration.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts, src/gpu/side.ts
- size: function
- cause: registration is checked only after all hosted rows have sampled
- confidence: sure

## A replaced registration still runs target callbacks on its remaining rows
- where: src/gpu/answers.ts:440 (Answers.answer)
- scenario: Register placeholder rows A and B. A's target installs the real list C on its first call. If B's target also has a registration branch, that obsolete callback can replace C before the fold retries. Answers.answer captured the old list and keeps iterating when the registration changes. The retry should take C without evaluating B's target.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: answer construction continues after its registration is replaced
- confidence: sure

## Rolling history retains object rows after their registration and host references are gone
- where: src/gpu/answers.ts:220 (Answers.record)
- scenario: On a mix with a short in-memory history, fold one looping target-filtered voice over an object row. Replace the row using the GPU subjects API and release the old object in the host, then keep repeating with fresh object rows. The standing Store uses weak keys for objects, but runs puts every object into a strong Map. Neither unregistering nor expiration of the history window can free an open entry, since the sweep only visits subjects with closed entries. The discarded rows accumulate for the lifetime of the looping voice even when none remain reachable from the host or registration.
- evidence: read
- severity: medium
- size: design
- cause: historical answer bookkeeping strongly keys open entries by object
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/hosted.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 6 findings, files read: 4 -->
