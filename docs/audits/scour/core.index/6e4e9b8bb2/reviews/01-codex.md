## checkPatch can miss subject mutation during state initialization
- where: src/testing.ts:109 (checkPatch)
- scenario: A state factory sets subject.ready = true and returns a fresh object each time → the freshness check changes the subject before the baseline is captured, so subsequent checks can return an empty list despite the mutation.
- evidence: read
- severity: medium
- size: line
- cause: subject baseline captured after the first callback
- confidence: sure

## The second step run can overwrite the first result before comparison
- where: src/testing.ts:155 (checkPatch)
- scenario: state returns a new wrapper around one shared nested object and step writes a different counter into that object on each run, while at returns a constant delta → the second run changes both wrappers' visible counter, so the checker misses different step outcomes.
- evidence: read
- severity: medium
- size: function
- cause: first run state is retained live across the second run
- confidence: sure

## checkPatch misses undeclared writes observed only in its second run
- where: src/testing.ts:144 (checkPatch)
- scenario: An at callback returns { x: 1 } in the first run and { x: 1, y: 1 } on the second with writes: ['x'] → the report mentions nondeterminism but omits the undeclared channel y.
- evidence: read
- severity: low
- size: line
- cause: only first run is scanned for stray keys
- confidence: sure

## snapshot throws for ordinary class instances with an inherited getter
- where: src/testing/deep.ts:42 (snapshot)
- scenario: A subclass defines an own value field over a getter-only property inherited from its base → the field exists legally on the source, but assigning it to the snapshot invokes the inherited getter-only descriptor and throws before checkPatch can run.
- evidence: read
- severity: medium
- size: line
- cause: assignment invokes inherited property behavior
- confidence: sure

## Deep checks miss changes to symbol and nonenumerable state
- where: src/testing/deep.ts:42 (snapshot), src/testing/deep.ts:79 (equal), src/testing/deep.ts:117 (sharedIn)
- scenario: A subject has a nonenumerable counter or a symbol-keyed status and at changes it → copying and comparison both omit the property, so checkPatch reports no mutation. A clone reusing a symbol-keyed nested object likewise passes ownership checking.
- evidence: read
- severity: medium
- size: function
- cause: own-key walks use Object.keys
- confidence: sure

## Deep equality treats sparse arrays of different lengths as equal
- where: src/testing/deep.ts:79 (equal)
- scenario: A subject contains [1] and at changes its length to 2 without populating the new index → both arrays still have just the key '0', so checkPatch misses the mutation.
- evidence: read
- severity: medium
- size: line
- cause: array length excluded from comparison
- confidence: sure

## Deep equality treats signed zeros as interchangeable
- where: src/testing/deep.ts:59 (equal)
- scenario: at changes a subject field from 0 to -0, or alternates those values in its delta → the checker treats the two readings as equal even though division and Math.atan2 distinguish them.
- evidence: read
- severity: low
- size: line
- cause: strict equality collapses signed zero
- confidence: sure

## clone check misses shared map keys
- where: src/testing/deep.ts:108 (sharedIn)
- scenario: clone returns new Map(state) for a state with object keys and primitive values → the checker only walks map values, so mutating a key through the copy still changes the original key without a diagnostic.
- evidence: read
- severity: medium
- size: function
- cause: map traversal omits keys
- confidence: sure

## clone check misses backing memory shared by distinct views
- where: src/testing/deep.ts:117 (sharedIn)
- scenario: clone returns state.subarray() for a Uint8Array state → comparison finds equal bytes and the ownership walk only sees primitive index values, so it approves a copy whose writes alter the original.
- evidence: read
- severity: medium
- size: function
- cause: ownership walk omits view buffers
- confidence: sure

## clone check approves shared mutable children behind a frozen parent
- where: src/testing/deep.ts:105 (sharedIn)
- scenario: clone shallow-copies { node: Object.freeze({ values: [] }) } → the shared node ends the walk, even though pushing through clone.node.values mutates both states.
- evidence: read
- severity: medium
- size: function
- cause: shallow freeze treated as deep immutability
- confidence: sure

## clone check misses source objects shared at different paths
- where: src/testing/deep.ts:102 (sharedIn)
- scenario: State has a and b holding distinct but equal objects and clone returns { a: state.b, b: state.a } → each positional comparison sees different references, so the checker approves two shared objects.
- evidence: read
- severity: medium
- size: design
- cause: lockstep comparison instead of source identity membership
- confidence: sure

## Snapshots of Node Buffers share the bytes they are supposed to preserve
- where: src/testing/deep.ts:26 (snapshot)
- scenario: A Node caller puts a Buffer in its subject and at increments a byte → Buffer.slice creates a view of the original bytes, so the baseline byte changes too and the checker misses the mutation.
- evidence: read
- severity: medium
- size: function
- cause: view snapshot dispatches to Buffer.slice
- confidence: sure

## checkPatch can approve a clone that breaks aliasing inside state
- where: src/testing/deep.ts:61 (equal)
- scenario: State has a and b pointing to one counter object, and clone copies that counter independently into a and b → equality accepts each pair and ownership finds no source references, but stepping the cloned state through a no longer changes the counter read through b.
- evidence: read
- severity: medium
- size: function
- cause: equality remembers compared pairs without preserving alias topology
- confidence: sure

## Deep checks treat distinct regular expressions as equal
- where: src/testing/deep.ts:79 (equal)
- scenario: A stateful patch clones a state containing /foo/i using /bar/i instead → both regular expressions have the same prototype and no enumerable own keys, so the checker accepts a clone that matches different input.
- evidence: read
- severity: low
- size: function
- cause: comparison omits RegExp pattern and flags
- confidence: sure

## A no-op patch can be accused of mutating a Map or Set subclass
- where: src/testing/deep.ts:29 (snapshot)
- scenario: A subject contains an instance of class Selection extends Set {} or class Cache extends Map {} → the snapshot substitutes a base Set or Map, and equal rejects the different prototype even if no callback changes anything.
- evidence: read
- severity: medium
- size: function
- cause: collection snapshots lose subclass prototypes
- confidence: sure

## checkPatch can call later phase samples with a timestamp earlier than the last step
- where: src/testing.ts:138 (checkPatch)
- scenario: A patch integrates state with step, remembering the last step's timestamp, and at reads the gap since that step → the default run advances steps through 500 ms but every at gets timestamp 0, so the checker exercises a negative gap that a normal read after those steps would not have.
- evidence: read
- severity: medium
- size: function
- cause: stepped timestamp is never carried into the read setting
- confidence: sure

## Anchored show cues can change length after starting
- where: src/show.ts:156 (playKind)
- scenario: Cue B starts 500 ms before A ends and has length 600. After B starts, explicitly fade A so its end moves earlier → B's started placement stays fixed while its end anchor follows A's new end, so B fades before its promised 600 ms have passed.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: design
- cause: the derived end resolves the target independently of the fixed start
- confidence: sure

## Structurally invalid show lengths are checked after earlier factories run
- where: src/show.ts:77 (voicesOf), src/show.ts:220 (play)
- scenario: Play a show with a valid first cue whose factory advances a sequence counter and a later cue with length: -1 (or an arc piece with that length) → the first factory runs and its voice is cued before the length error, so dropping the owner cannot undo the factory's counter advance. The preflight should catch the invalid length before cueing anything.
- evidence: read
- severity: medium
- size: function
- cause: explicit length validation runs during factory evaluation
- confidence: sure

## A warning can suppress a later error for the same object
- where: src/warn.ts:24 (errorOnce)
- scenario: A GPU twin check logs a CPU/GPU mismatch for its runner, then an exception occurs while processing another sample of the same check → errorOnce receives that runner but suppresses the first error because warnOnce already recorded it.
- evidence: read
- severity: low
- size: line
- cause: warnings and errors share one deduplication set
- confidence: sure

## An empty arc cue can create an open owner that never plays
- where: src/show.ts:124 (check)
- scenario: Play a show containing { active: [], hold: 'open' } → preflight accepts the empty array as a part, then playArc treats it as absent and creates an open arc with no children. It stays until released or stopped, while omitting the empty array rejects the same partless cue.
- evidence: read
- severity: low
- size: function
- cause: preflight and playback disagree about empty parts
- confidence: sure

## Files read
src/gpu.ts
src/index.ts
src/lean.ts
src/shared.ts
src/show.ts
src/testing.ts
src/testing/deep.ts
src/types.ts
src/warn.ts

<!-- done: 20 findings, files read: 9 -->
