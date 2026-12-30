## A paged GPU mix keeps every old drop clock in RAM
- where: src/gpu/reads.ts:231 (Reads.drop)
- scenario: Run a long-lived shader voice weighted by a signal that reads dt, with a history store and a short in-memory window. Repeatedly drop the same registered subject, then fold it again in a later frame. Each life adds a drop snapshot. Drops at distinct, seekable frames survive the sweep, and Reads.read disables age-based pruning when a pager exists. The snapshots accumulate in RAM until the voice or registration leaves, although paged history promises a bounded memory window.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: design
- cause: drop clock snapshots have no paging path
- confidence: sure

## A hosted shader can throw after replacing its subject registration
- where: src/gpu/hosted.ts:175 (Hosted.values)
- scenario: While a new shader compiles, let its JS at callback replace a two-subject registration with a new list on its first invocation, then return a value. Give the mix a host object and have the callback read a property from setting.host. GpuSide.subjects clears the hosted rows and sets the in-flight setting's host to undefined. Hosted.values still invokes at for the second old subject, so the property read throws before dispatch can retry the new list. The same registration change can leave Reads invoking weight callbacks for subjects the host just removed. The fold should stop invoking callbacks for the abandoned registration and retry with the new one.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/prepare.ts, src/gpu/reads.ts
- size: design
- cause: registration validity is checked after the whole callback loop
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/reads.ts
src/gpu/weight.ts

<!-- done: 2 findings, files read: 4 -->
