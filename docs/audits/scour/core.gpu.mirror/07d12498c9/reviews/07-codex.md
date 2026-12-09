## Inspecting dirty rows can strand a re-numbered subject on its initial stretch
- where: src/gpu/mirror.ts:141 (dirtyRows)
- scenario: Start with registered A and B numbered, drop A, retarget registered C so it takes A's freed number, and retarget A so it gets a new number. Call `dirtyRows()` before `prepare()`, as the mirror tests do after retargets. The inspection caches A's new number in `rowsFor` while the old number still claims A's row. During preparation, rechecking the old number clears A's row to -1. The new number already has a cached row list, so it never repairs the row's slot. A's GPU row uses the initial stretch even after its retarget commits. Inspection should leave the subsequent fold unchanged.
- evidence: read
- severity: low
- fix: src/gpu/numbering.ts
- size: function
- cause: dirty-row inspection mutates numbering before stale slots are rechecked
- confidence: sure

## A motion callback can leave a released subject mapped to a freed slot
- where: src/gpu/mirror.ts:203 (prepare)
- scenario: Keep A and B registered and met on a bounded glide. When A's timed change commits, have its per-subject bounds callback drop B once. Release notifies the mirror after the frame's only recheck. The second touched-set pass uses the cached slot for B and then clears its notification. B's row keeps its released stretch instead of returning to a fresh stretch. If B had a pending change, a later advance can also read the freed slot's pending flag after release removed the queue.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: notifications raised during advance skip numbering validation
- confidence: sure

## A later initializer can leave an earlier subject's forgotten stretch cached in a new mirror
- where: src/gpu/numbering.ts:39 (constructor)
- scenario: Register unmet A and B with a spring whose `from` reads a mutable position. Use the cross-subject initializer pattern exercised in the mirror tests, with B's initializer changing A's position and dropping A once. A's first stretch was cached before B ran. Drop clears the patch's first-stretch cache before the new mirror installs its watch, and the final numbering pass only checks whether A has a slot. GPU draws A from its pre-drop position while the next CPU sample starts it from the new position.
- evidence: read
- severity: low
- fix: src/gpu/mirror.ts
- size: function
- cause: the construction pass retains first stretches invalidated before the watch is installed
- confidence: sure

## A sleeping motion's same-frame preview differs between CPU and GPU
- where: src/gpu/mirror.ts:247 (write)
- scenario: Meet a spring subject, let it settle, read the mix as inert, then call the spring's untimed `set` to move the subject before the next sync. Read the GPU channel at the current frame. The change is marked as dozing, so `advance` correctly leaves it queued, but the mirror uploads the old stretch. A live CPU sample at the same time uses `peek` to show the set immediately without committing it. The GPU should show that same preview while leaving wake-time stamping intact.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: mirror represents committed stretches only when the CPU previews a dozing change
- confidence: sure

## Retargets raised by a release callback miss the current GPU frame
- where: src/gpu/mirror.ts:203 (prepare)
- scenario: Register A followed by B and meet both on a bounded glide. Queue a change for A and have its bounds callback issue a one-shot, already-due `set` for B when A's change lands. B had no pending change at the start of preparation. The mirror adds B to the write pass but never advances it in this frame, so B is rendered from its prior stretch. Sampling A then B on the CPU commits B's set and shows its new position in the same frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: newly touched subjects only enter row serialization after the advance pass
- confidence: sure

## Files read

src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 5 findings, files read: 5 -->
