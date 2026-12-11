## A mix with a declared host type can omit the host its patches dereference
- where: src/types/mix.ts:38 (MixOptions.host)
- scenario: Make a mix with host type `{ speed: number }` and omit the options, then cue a patch that reads `setting.host.speed`. The public signatures accept both calls, but the patch receives undefined and throws on an ordinary probe. The mix should require that host or expose its absence to the patch's type.
- evidence: read
- severity: medium
- fix: src/types/patch.ts, src/engine/mix/mixer.ts, src/lean.ts
- size: design
- cause: optional host input paired with a required callback host
- confidence: sure

## Kit rejects a replacement channel whose value can intentionally be null
- where: src/types/channel.ts:56 (Kit)
- scenario: Model a selected item as `{ selection?: string | null }`, where a voice writes null to clear the selection and omits the field to leave the selection alone. `kit<Pose>({ selection: last<string | null>() })` fails type checking because the kit requires `Channel<string>`, even though the fold skips only undefined and can carry null as a replacement value. The kit should preserve null in the pose's value type.
- evidence: read
- severity: low
- fix: src/types/channel.ts
- size: line
- cause: NonNullable strips both the absence sentinel and a usable value
- confidence: sure

## Historical projection docs promise the previous frame's pose for an in-between time
- where: src/types/mix.ts:326 (Mix.project)
- scenario: Sync a linear 0-to-100 keys voice at mix times 0, 100, and 200 with history. When projecting back to 50, the engine takes the frame at 0 as the history cut and evaluates the voice at 50. The documented instruction to read the last frame as it showed would instead tell a caller to expect the pose at 0.
- evidence: read
- severity: medium
- fix: src/types/mix.ts
- size: line
- cause: the history cut is documented as the sampling time
- confidence: sure

## The frame-seek docs measure history retention in host time
- where: src/types/mix.ts:396 (Mix.seek)
- scenario: Run at rate 2 with a 1,000 ms in-memory history tape, hold the clock briefly at one mix time, then resume at rate 2. Try to seek to a held frame 750 host ms later. The frame is more than 1,000 mix ms old and is already outside memory, though the numbered-frame docs give it a 1,000 host ms retention window.
- evidence: read
- severity: low
- fix: src/types/mix.ts
- size: line
- cause: frame retention documented in the wrong clock units
- confidence: sure

## An explicitly undefined paging option passes the blend type and throws
- where: src/types/mix.ts:191 (Mix.blend)
- scenario: A caller composing cue options can pass `{ as: undefined }` to `blend` under the repository's TypeScript settings. The declaration accepts that empty option, but the implementation tests property presence and throws before cueing any member. An undefined descriptor should act like an omitted descriptor.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: line
- cause: optional never allows undefined while the guard tests for key presence
- confidence: sure

## Prepared transport history can expire while mix time stands still
- where: src/types/transport.ts:62 (Transport.prepare)
- scenario: With a 30 ms paging window, prepare an already-paged frame, set the transport rate to zero, and keep syncing and announcing marks for 40 host ms. The loaded page expires and a projection of that frame needs another prepare even though no mix time passed. The public contract should mention the host-clock expiry.
- evidence: read
- severity: low
- fix: src/types/transport.ts
- size: line
- cause: the documented lifetime omits the host-clock age check
- confidence: sure

<!-- A documentation search inadvertently returned a prior review excerpt about Channel.scale. The excerpted issue is excluded from these findings. -->

## Files read
src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts
<!-- done: 6 findings, files read: 4 -->
