## A failed GPU fold makes the next GPU read ignore intervening CPU probes
- where: src/gpu/reads.ts:220 (Reads.read)
- scenario: Submit a voice with weight `(_, s) => s.dt / 100` at 60 ms. At 80 ms cue an unsupported writer on its channel and probe the CPU fallback. Remove that writer and resume the GPU fold at 100 ms. If the fallback dispatch submitted no output, it never called commit, so the old active set skips resume and the signal gets 40 ms instead of 20 ms.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: active set describes the last successful submission
- confidence: sure

## CPU fallback reuses a stale subject clock if the CPU already met the subject
- where: src/gpu/met.ts:73 (Met constructor sample hook)
- scenario: While the first kernel compiles, probe a subject on the CPU at 20 ms for a shader voice with weight `(_, s) => s.dt / 100`. Submit GPU folds at 40 and 60 ms, then force CPU fallback at 80 ms by cueing an unsupported writer on the same channel. The existing CPU subject record bypasses the GPU sample hook and the signal counts 60 ms from the CPU probe instead of 20 ms from the last submission.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts, src/engine/fold/weigh.ts
- size: function
- cause: GPU sample handoff runs only on record creation
- confidence: sure

## Registering a CPU-probed subject resets its GPU signal clock to the voice origin
- where: src/gpu/reads.ts:220 (Reads.read)
- scenario: Keep folding a weighted loop on the GPU for registered subject A while probing unregistered subject B on the CPU. Probe B at 80 ms, register A and B together, then submit at 100 ms. Relist starts B's clock empty and the active voice skips importing B's CPU probe. Its signal gets 100 ms for a voice cued at zero instead of 20 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: CPU clock import is gated by voice activity instead of subject clock availability
- confidence: sure

## A staggered row can put an exact pass boundary in the preceding pass
- where: src/gpu/row-clock.ts:49 (rowClock)
- scenario: Cue an endless 1000 ms shader loop with a subject delayed by 1500.3 ms. At mix time 2500.3 ms that subject is just inside pass 1 on the CPU. The GPU row base is 2000 and its packed clock is about 500.2999878. The packed delay is about 1500.3000488. Their subtraction is about -1000.000061, which selects pass 0 near phase 1. A shader that displays the pass index shows the previous pass at the boundary.
- evidence: read
- severity: medium
- fix: src/gpu/timings.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: clock and stagger round independently before boundary classification
- confidence: sure

## A looping voice retains one GPU meeting per frame indefinitely with paged history
- where: src/gpu/met.ts:125 (Met.first)
- scenario: Run a registered looping voice every frame with a history store and a five-second in-memory window. Met.first always returns zero with a pager, so mark appends each new frame to the live voice's takes array even after that frame has been paged out. The array grows linearly with runtime despite the history memory window.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: design
- cause: GPU meeting history bypasses paging
- confidence: sure

## Files read

src/gpu/met.ts
src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/table.ts
src/gpu/unread.ts
src/gpu/weight.ts

<!-- done: 5 findings, files read: 6 -->
