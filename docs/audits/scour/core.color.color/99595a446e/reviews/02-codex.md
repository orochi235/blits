## Four-component hue interpolation changes an authored gray endpoint
- where: src/values/color/color.ts:88 (lerpLch)
- scenario: Call ink(last()).lerp([0.5, 0.00009, 0, 1], [0.5, 0, 0.15, 1], 0). The result moves the first stop's small but nonzero chroma from the a axis to the b axis even at zero progress. The endpoint should retain the authored components, as mixHex and lerpInk preserve their own endpoints.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing endpoint guards
- confidence: sure

## Color dodge promises white over black but preserves black
- where: src/values/color/stack-rules.ts:45 (colorDodge)
- scenario: Lay a full-opacity white colorDodge() layer over black. The rule's documentation says white blows the base out to white, but all three channels remain black because dodge checks the zero base before the white source. The documented rule should name the black-base exception.
- evidence: read
- severity: low
- fix:
- size: line
- cause: omitted zero-base exception
- confidence: sure

## Color burn promises black over white but preserves white
- where: src/values/color/stack-rules.ts:54 (colorBurn)
- scenario: Lay a full-opacity black colorBurn() layer over white. The rule's documentation says black burns the base to black, but all three channels remain white because burn checks the white base before the zero source. The documented rule should name the white-base exception.
- evidence: read
- severity: low
- fix:
- size: line
- cause: omitted white-base exception
- confidence: sure

## A spring released from gray can lose its supplied chromatic velocity
- where: src/values/color/lch.ts:119 (closedLch)
- scenario: Cue an ink spring from [0.5, 0, 0, 1] to [0.5, 0, 0.15, 1] with velocity [0, 0.2, 0, 0]. The gray start takes the target's hue, so the rate conversion projects the supplied a-axis velocity onto the b axis and zeros the angular rate. The spring starts with essentially zero chromatic velocity instead of the supplied a-axis motion. A spring retarget at neutral can lose its carried velocity the same way.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: polar velocity projection at zero chroma
- confidence: sure

## An ink channel from another loaded copy loses hue motion
- where: src/values/color/color.ts:137 (roundsHue)
- scenario: Load two copies of blits in one realm, build a channel with copy A's ink(), then cue a red-to-cyan tween in copy B's mix using that channel. Copy B's cue calls its own spaceOf, and roundsHue compares the channel's lerp against copy B's private lerpInk by identity. Without a blend-rule record for plain ink, the motion falls back to Cartesian OKLab and loses chroma instead of turning round the hue. The same lookup misses foreign ink(last()) and deprecated round color channels without a mode.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: module-local function identity for a shared channel capability
- confidence: sure

## A neutral voice can give canceled ink a vivid hue
- where: src/values/color/color.ts:103 (inked)
- scenario: Merge ink contributions [0.5, 0.15, 0, 1] and [0.5, -0.15, 0, 1]. They cancel to gray. Now merge oklab(0xffffff) at full weight. The white conversion has a b residual of about 3.7e-8, which still exceeds CANCEL after division by the total coverage of 3. shows treats that residual as the hue and restores about 0.1 chroma from the other voices, yielding a visibly colored pose. White should affect lightness and average chroma without supplying a hue.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: neutral conversion residue counted as a hue vote
- confidence: sure

## Negative coverage can turn an ordinary color into a blend layer
- where: src/values/color/color.ts:313 (toHex), src/values/color/color.ts:336 (css)
- scenario: On color(), drift from [1, 0, 0, 1] with velocity [0, 0, 0, -2] using a spring with zero stiffness and damping. At 1000 ms the pose is [1, 0, 0, -1]. toHex(pose, 0xffffff) interprets the fourth component as the multiply tag and turns the white backdrop cyan. css likewise returns an opaque blend color. Nonpositive coverage should leave the backdrop alone and produce transparent CSS.
- evidence: read
- severity: medium
- fix: src/values/color/blend-modes.ts, src/gpu/wgsl/channels.ts
- size: design
- cause: blend tags overlap numeric coverage in the four-component pose format
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/lch.ts
src/values/color/stack-rules.ts

<!-- done: 7 findings, files read: 3 -->
