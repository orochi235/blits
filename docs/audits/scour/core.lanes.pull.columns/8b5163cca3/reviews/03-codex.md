## Numeric lane roles ignore the channel's custom lerp
- where: src/engine/lanes/pull/gather.ts:125 (gatherScalar)
- scenario: Give a stock sum channel a lerp that picks the incoming value at the midpoint, then cue two equally weighted members of one role with values 2 and 10 and probe at full gain. The scalar lane gathers 6 while the general role uses the custom lerp and gathers 10. The keys path has the same issue in gatherInto.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: role gathering hardcodes linear interpolation for plain scalars
- confidence: sure

## Files read

src/engine/lanes/pull/columns.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/layout.ts

<!-- done: 1 findings, files read: 3 -->
