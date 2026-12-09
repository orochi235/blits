## A nested span's child priority overwrites its own fit priority
- where: apps/playground/src/blits/cueGroups.ts:199 (cueAll / ready)
- scenario: Set an inner span's own priority to strong and its priority as a child of the outer span to weak. Give the inner span a 500 ms budget, a 1,000 ms weak child, and an empty fit pipeline. The inner span keeps the over-budget child because the weak child hint overwrites its strong fit priority. The hint should affect the outer span's claim for the inner span while the inner span still applies its strong budget policy.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/engine/time/spans.ts
- size: design
- cause: two independent priorities share one spec field
- confidence: sure

## An invalid wave phase crashes the playground's cue pass
- where: apps/playground/src/blits/cueGroups.ts:185 (cueAll / ready)
- scenario: Enter a phase of 1.05 in the wave phase field. WaveFields accepts the finite edit and specOf calls wave(), which correctly refuses it. The throw escapes ready() before either cue try block, aborting the whole rebuild. The playground should report the wave's field error and still cue the valid voices.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/spec.ts
- size: function
- cause: wave construction runs outside error handling
- confidence: sure

## A member-specific cue error leaves the rest of an omitted blend unmarked
- where: apps/playground/src/blits/cueGroups.ts:265 (cueAll / cueMembers)
- scenario: Load a two-member blend whose shared start anchor names the first member and has no matching announcement. The library refuses that member's self-wait before cueing either voice. Only that member gets an error, so the playground's error-derived fault indicators show the other voice as healthy even though it has no handle. Report the original cue error on the failing member and the blend failure on its siblings.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: member-indexed cue failures suppress sibling errors
- confidence: sure

## The blend button offers an activation that its handler silently rejects
- where: apps/playground/src/blits/blend.ts:142 (blendActivationFault)
- scenario: Give two unblended voices A and B the same role and anchor the first voice A to start with B. Activating the blend would copy the anchor to B and make B wait on itself. BlendField enables the button because blendActivationFault only checks for lost targets on unchanged anchors. setBlend rejects the activation and clicking the button does nothing. The activation check should give the reason before the click.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: activation diagnostics omit the self-wait check
- confidence: sure

## A wire from a blend member can anchor that member to a different source
- where: apps/playground/src/blits/wire.ts:121 (placed)
- scenario: Put two finite top-level voices named beat and layer in one blend and announce a host mark named beat at 200 ms. Drag the end of voice beat onto the start of layer. The shared anchor is accepted as after beat because the same-name host mark prevents a self-wait. The beat voice starts at the announcement, while layer starts after the beat voice ends. The wire should be refused because its requested source cannot answer for every member receiving the shared anchor.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: source identity checked only for the drop target
- confidence: sure

## An announcement's tag must be unique even when the first tagged match identifies it
- where: apps/playground/src/blits/wire.ts:89 (queryForMark)
- scenario: Announce beat at 100, 300, and 500 ms with the accent tag on the last two. Drag the 300 ms mark onto an unscored reply. The edit is declined because the tag also appears on the later mark and 300 ms is neither time extreme. A beat query with tag accent and resolver first selects the dragged announcement.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: tag uniqueness tested against later announcements the resolver cannot pick
- confidence: sure

## Blend activation tests for lost anchors before applying the blend's cue order
- where: apps/playground/src/blits/blend.ts:141 (blendActivationFault)
- scenario: In cue order A, C, B, reply, give A and B the same unblended role. Give C and B the tag lead and a mark peak, and anchor reply to peak of the last voice tagged lead. The reply initially follows B. Activating the blend would remove B's peak and cue B next to A, so C would become the last match and supply a valid peak. Activation is instead blocked because the precheck copies A's marks to B while still treating B as the last match.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: activation validation evaluates the intermediate unblended order
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts

<!-- done: 7 findings, files read: 5 -->
