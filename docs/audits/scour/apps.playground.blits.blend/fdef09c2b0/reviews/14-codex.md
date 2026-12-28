## An explicit end does not remove an owner's dependency on its children's coast
- where: apps/playground/src/blits/anchor.ts:198 (waitsOnSelf)
- scenario: Give an owner on score A an explicit end at 5000 ms and two finite children in a blend. Edit the shared placement so the children start at the owner's coast with an explicit score query. The blend edit accepts the placement because it traces the owner's coast through the explicit end, but blits calculates the owner's coast from its children's coast and neither child can start.
- evidence: read
- severity: medium
- size: function
- cause: child-dependent coast treated as the owner's out side
- confidence: sure

## A matching voice without the requested mark can hide a cycle
- where: apps/playground/src/blits/anchor.ts:206 (waitsOnSelf)
- scenario: Lead and Backup share a tag, and only Lead has a custom peak mark. Follower starts at the earliest peak among voices with that tag. Wire Follower's start to Lead's start. The check accepts Backup as an escape from the cycle, but Backup cannot answer peak and Follower and Lead both remain pending.
- evidence: read
- severity: medium
- size: function
- cause: cycle check considers all query matches regardless of mark availability
- confidence: sure

## An uncued voice can hide the loss of the only working anchor target
- where: apps/playground/src/blits/anchor.ts:132 (losesAnchor)
- scenario: Two top-level voices are tagged lead, but one has a syntax error in its patch and cannot cue. A third voice starts with the earliest start tagged lead. Move the working lead into a group. The remaining top-level lead still passes the composition-only target check, so the move is accepted. After rebuild the third voice has no matching sibling in the mix and loses its placement.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: design
- cause: target availability is checked against authored rows instead of cued voices
- confidence: sure

## A wire refuses a repeated announcement that a tagged last query can select
- where: apps/playground/src/blits/wire.ts:89 (queryForMark)
- scenario: Announce beat at 100, 200 and 300 ms in that order. Tag the first two verse and the last chorus. Drag the 200 ms mark to a voice's start, with no voices named beat. The target is neither first nor last overall, verse is already present on the first mark, and 200 is neither time extreme, so the drag is refused. A query for beat tagged verse with the default last resolver selects exactly the dragged mark.
- evidence: read
- severity: low
- size: function
- cause: tag-based selection tries first but omits last
- confidence: sure

## An owner can be wired to start at its own child's start
- where: apps/playground/src/blits/anchor.ts:208 (waitsOnSelf)
- scenario: Put an owner and its child on the same named score, with the child starting 200 ms into the owner's clock. In Both, wire the child's start port to the owner's start port. The explicit score query can see the child and the check sees no anchor on the child, so it accepts the wire. The child's mix-time start depends on the owner's start, and neither start can be placed.
- evidence: read
- severity: medium
- size: function
- cause: the dependency walk omits the owner's start from the child's start
- confidence: sure

## Files read

apps/playground/src/blits/anchor.ts
apps/playground/src/blits/blend.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts
<!-- done: 5 findings, files read: 4 -->
