## Motion reads promise the input's literal type for interpolated values and velocities
- where: src/types/motion.ts:43 (Moving.read)
- scenario: Use a readonly coordinate pair with literal endpoints, for example a spring typed with V = readonly [0 | 100, 0] and endpoints [0, 0] and [100, 0]. The declared read says its first coordinate and first velocity are always 0 or 100, but a mid-flight read returns other numbers. The read type should preserve the axes while widening the numeric components.
- evidence: read
- severity: medium
- fix: src/types/motion.ts, src/values/motion/motion.ts
- size: design
- cause: input type reused for computed output
- confidence: sure

## Glide options accept edge behavior with no bounds to apply it to
- where: src/types/motion.ts:139 (GlideOptions.edge)
- scenario: Configure a momentum scroll with glide('y', { from: 0, velocity: 1000, edge: 'stop' }) after removing its bounds. The declaration accepts the now-inoperative edge setting. glide constructs its unbounded COAST law and silently ignores 'stop'. The options should require bounds when specifying edge behavior or spring-back stiffness.
- evidence: read
- severity: low
- fix: src/types/motion.ts
- size: design
- cause: bounded-only options are independent of bounds
- confidence: sure

## A typed patch can read required state with no initializer
- where: src/types/patch.ts:234 (Patch.state)
- scenario: Author a function patch with S = { x: number } and an at callback that reads setting.state.x, then omit state from its options. The patch and cue typecheck, but the first probe throws because the subject record initializes state to undefined. The declaration should require a state factory when S excludes undefined.
- evidence: read
- severity: medium
- fix: src/types/patch.ts, src/values/motion/patch.ts
- size: design
- cause: state initializer optional independently of the state type
- confidence: sure

## Patch.at permits detached calls that throw for stock patches
- where: src/types/patch.ts:223 (Patch.at)
- scenario: Destructure at from a keys patch to pass it to a standalone sampler that supplies phase, subject, and setting. The extracted call is accepted by the declared signature, but keys.at falls through to builtOf(this) with undefined and throws. Wave and motion patches also read their receiver. The method contract should require or document a bound receiver.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: design
- cause: receiver-dependent methods have no declared receiver
- confidence: sure

## Reading a dropped mix through its watcher changes which subjects the mix knows
- where: src/types/watch.ts:86 (Watched.read)
- scenario: Sync a registered mix on a transport, drop it, then inspect a newly selected subject with entry.read(subject). The description promises a projection that changes nothing. The stopped-time fallback calls the live probe, which links the new subject in mix.chains. A subsequent entry.knows(subject) returns true even though the host never read or named it.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: stopped-time probe is documented as an observational read
- confidence: sure

## An explicit velocity read can call a stateful patch before its state exists
- where: src/types/patch.ts:233 (Patch.velocity)
- scenario: Cue a patch with state: () => ({ speed: 20 }) and velocity returning { x: setting.state.speed }. Ask its handle for read(subject, 0) before the subject's first probe. The explicit time passes fnRead's time check, but fnRead takes state from the missing subject record and invokes the callback with undefined. It throws where the caller should receive an initialized reading or an unavailable result.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: explicit reads bypass subject state initialization
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 6 findings, files read: 3 -->
