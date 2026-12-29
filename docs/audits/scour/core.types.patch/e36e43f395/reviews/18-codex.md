## Channel.copy tells authors a fold needs a custom copier even for a plain array
- where: src/types/channel.ts:47 (Channel.copy)
- scenario: Use the array-rest fold pattern in test/rest.test.ts for a custom channel. The comment says cue refuses a fold with no copy, but checkFold in src/engine/fold/blank.ts accepts copyable rests and the engine makes the array copy itself. The API should say which rests actually need a custom copier.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional documentation for a conditional check
- confidence: sure

## A hand-written stateful patch can omit its required initializer
- where: src/types/patch.ts:284 (Patch.state)
- scenario: Follow the hand-written stepped patch pattern in test/time-map.test.ts with Patch<number, Pose, { n: number }> and a step that increments state.n. Omit the state method. The patch still typechecks and can be cued, although it cannot supply the state its own step requires. The public type should enforce the initializer requirement it documents, as patch() does.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: optional initializer independent of the state type
- confidence: sure

## GlideOptions accepts edge options on a glide with no bounds
- where: src/types/motion.ts:143 (GlideOptions)
- scenario: Remove the bounds from the stop-edge fling pattern in test/glide-edges.test.ts while leaving edge: 'stop' or stiffness: 300. The options still typecheck, but glide throws at construction because those fields act only at bounds. The inverse mismatch also typechecks: test/settle-speed.test.ts combines bounds with settleOn: 'speed', which glide rejects. Bounded and unbounded option variants can express these requirements.
- evidence: read
- severity: low
- fix: src/values/motion/motion.ts, test/glide-edges.test.ts, test/settle-speed.test.ts
- size: design
- cause: bounded and unbounded options declared together
- confidence: sure

## PatchFor lets a patch narrow the host type its mix supplies
- where: src/types/patch.ts:347 (PatchFor)
- scenario: Reuse the documented near patch from site/src/snippets/guides/patch-library/glow.ts in a mix whose host type is { pointer: GlowHost['pointer'] | undefined }, with pointer undefined while the input layer initializes. The wider host is accepted because Patch's setting parameters are bivariant and PatchFor checks at with any for the setting. Cue's reads check sees a pointer field and accepts it. A probe then throws at pointer.x. The cue type should require the mix's host to satisfy the patch's host contract.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/types/mix.ts
- size: design
- cause: host variance is erased at the cue boundary
- confidence: likely

## A built keyframe's vector coordinates remain writable through its public delta
- where: src/types/patch.ts:72 (Keyframe.delta)
- scenario: Use the number[] vector stops from test/values/motion/key-path.test.ts. Given a stop's defined delta.p, assigning delta.p[0] typechecks because the union still admits the mutable number[] arm. The original patch's built track holds a separate copy, while a fresh spread copy builds its track from the edited metadata and plays a different coordinate. The published stop needs a read-only value type.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: readonly wrapper leaves a mutable vector alternative
- confidence: sure

## Timing.rate omits when the reported rate was measured
- where: src/types/timing.ts:66 (Timing.rate)
- scenario: Follow the departed child case in test/timing.test.ts. The child leaves at rate 1 and the owner later speeds up and ramps. Timing still reports rate 1 and pass 100 because it uses the rate at departure. The field describes the rate through its owners and mix without saying departed voices use the historical rate, so consumers can read those numbers as coming from the current clocks.
- evidence: read
- severity: low
- fix:
- size: line
- cause: omitted time reference for departed voices
- confidence: sure

## Files read

src/types/channel.ts
src/types/motion.ts
src/types/patch.ts
src/types/timing.ts

<!-- done: 6 findings, files read: 4 -->
