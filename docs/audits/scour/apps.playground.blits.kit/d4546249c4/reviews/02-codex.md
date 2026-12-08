## A nested span's parent-facing priority overwrites its own fit priority
- where: apps/playground/src/blits/cueGroups.ts:191 (cueAll)
- scenario: Give a nested span its own strong priority and a weak parent-facing hint. The hint overwrites the priority set by groupSpecOf before m.span constructs its fit. When the nested span's children exceed its budget after fitting, its now-weak fit lets them overrun instead of applying its strong spill policy. Conversely, setting only the span's own priority also sets its priority in the parent fit, which should default to weak.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts, src/types/voice.ts
- size: design
- cause: shared field for span priority and child priority
- confidence: sure

## A wave member prevents its blend from being cued in other solos
- where: apps/playground/src/blits/cueBlend.ts:44 (silent)
- scenario: Blend a glow wave with a glow keys voice and open the keys solo. The muted wave still has its wave options but advertises no writes. The engine's checkPatch sees that its wave plan writes glow, throws, and rejects the whole blend, leaving the selected keys voice absent even though the full mix cued it.
- evidence: read
- severity: medium
- size: line
- cause: silent patch retains active wave metadata
- confidence: sure

## A failed pull can partially replace the previous frame
- where: apps/playground/src/blits/playerColumns.ts:45 (tryPull)
- scenario: Pass the same output and scratch, as the course does. If the mix throws after writing the first subject, those writes survive the error. With separate buffers, a caller can also reach partial output when a later destination column is too small for its scratch column. The helper returns an error while out contains a mixture of old and new values despite its last-frame guarantee.
- evidence: read
- severity: low
- size: function
- cause: output mutation before all writes can succeed
- confidence: sure

## Picked-subject samples can pair a current pose with stale weights
- where: apps/playground/src/blits/playerColumns.ts:87 (sampleOf)
- scenario: When the bulk pull fails on an earlier subject before reaching the picked subject, that subject's handle weights can still be zero or from its previous read. sampleOf records them before successfully probing the picked subject, which updates the handle weights. The resulting sample carries the picked subject's current pose with its stale weights.
- evidence: read
- severity: medium
- size: line
- cause: cached weights read before the corresponding probe
- confidence: sure

## Ordered color rules ignore the fifth overlapping color voice
- where: apps/playground/src/blits/kit.ts:163 (colorChannel)
- scenario: Give five unroled color keys voices overlapping starts on the same subject and select Overlay. The kit creates the stock four-layer stack, so the fifth layer is omitted even though the composition supports all five voices and the rule is described as laying each voice over the base.
- evidence: read
- severity: medium
- size: function
- cause: ordered color channel uses the library's four-layer default
- confidence: sure

## Files read

apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/playerColumns.ts
apps/playground/src/blits/readBack.ts

<!-- done: 5 findings, files read: 6 -->
