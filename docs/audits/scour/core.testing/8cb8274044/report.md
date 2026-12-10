# core.testing: saturation

Repeated blind reviews of the area `core.testing` (5 files, 795 lines) at the frozen commit
`8cb8274044`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.06. `skulkr scour report core.testing` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   7 |        8 |   8 |   0 |          – |      – |        – | $0.23 |    $0.03 |     2.7 |
|   2 | codex  |       10 |   4 |       14 |  10 |   4 |       20.3 |    6.3 |    30.9% | $0.33 |    $0.04 |     4.5 |
|   3 | codex  |       11 |   7 |       22 |  17 |   3 |       54.1 |   32.1 |    49.8% | $0.23 |    $0.04 |     3.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       42 |       88.9 |   46.9 |    34.0% |       – |
| all sources | Chao2     |         6 |       42 |        3.0 |   46.9 |    34.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                      | where                                                                                                 | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | checkPatch can miss subject mutation during state initialization                                            | src/testing.ts:109 (checkPatch)                                                                       |     – |     0 | medium   |
| D2  | The second step run can overwrite the first result before comparison                                        | src/testing.ts:155 (checkPatch)                                                                       |     – |     0 | medium   |
| D3  | checkPatch misses undeclared writes observed only in its second run                                         | src/testing.ts:144 (checkPatch)                                                                       |     – |     0 | low      |
| D4  | snapshot throws for ordinary class instances with an inherited getter                                       | src/testing/deep.ts:42 (snapshot)                                                                     |     – |     0 | medium   |
| D5  | Deep checks miss changes to symbol and nonenumerable state                                                  | src/testing/deep.ts:42 (snapshot), src/testing/deep.ts:79 (equal), src/testing/deep.ts:117 (sharedIn) |     – |     0 | medium   |
| D6  | Deep equality treats sparse arrays of different lengths as equal                                            | src/testing/deep.ts:79 (equal)                                                                        |     – |     0 | medium   |
| D7  | Deep equality treats signed zeros as interchangeable                                                        | src/testing/deep.ts:59 (equal)                                                                        |     – |     0 | low      |
| D8  | Clone check misses shared map keys                                                                          | src/testing/deep.ts:108 (sharedIn)                                                                    |     – |     0 | medium   |
| D9  | Clone check misses backing memory shared by distinct views                                                  | src/testing/deep.ts:117 (sharedIn)                                                                    |     – |     0 | medium   |
| D10 | Clone check approves shared mutable children behind a frozen parent                                         | src/testing/deep.ts:105 (sharedIn)                                                                    |     – |     0 | medium   |
| D11 | Clone check misses source objects shared at different paths                                                 | src/testing/deep.ts:102 (sharedIn)                                                                    |     – |     0 | medium   |
| D12 | Snapshots of Node Buffers share the bytes they are supposed to preserve                                     | src/testing/deep.ts:26 (snapshot)                                                                     |     – |     0 | medium   |
| D13 | checkPatch can approve a clone that breaks aliasing inside state                                            | src/testing/deep.ts:61 (equal)                                                                        |     – |     0 | medium   |
| D14 | Deep checks treat distinct regular expressions as equal                                                     | src/testing/deep.ts:79 (equal)                                                                        |     – |     0 | low      |
| D15 | A no-op patch can be accused of mutating a Map or Set subclass                                              | src/testing/deep.ts:29 (snapshot)                                                                     |     – |     0 | medium   |
| D16 | checkPatch can call later phase samples with a timestamp earlier than the last step                         | src/testing.ts:138 (checkPatch)                                                                       |     – |     0 | medium   |
| D17 | checkPatch calls step without binding the patch as its receiver                                             | src/testing.ts:124 (checkPatch)                                                                       |     – |     0 | medium   |
| D18 | checkPatch misses writes to undeclared symbol channels                                                      | src/testing.ts:147 (checkPatch)                                                                       |     – |     0 | low      |
| D19 | checkPatch samples zero-duration patches at phases they can never receive                                   | src/testing.ts:132 (checkPatch)                                                                       |     – |     0 | medium   |
| D20 | checkPatch throws on a null delta instead of returning a problem                                            | src/testing.ts:147 (checkPatch)                                                                       |     – |     0 | low      |
| D21 | checkPatch misses subject mutations made by its final state runs after it has checked the subject.          | src/testing.ts:152 (checkPatch)                                                                       |     – |     0 | low      |
| D22 | checkPatch misses a shared mutable child returned by a state factory.                                       | src/testing.ts:111 (checkPatch)                                                                       |     – |     0 | medium   |
| D23 | checkPatch never exercises timestamp-dependent reads beyond time zero.                                      | src/testing.ts:138 (checkPatch)                                                                       |     – |     0 | low      |
| D24 | A thrown step escapes checkPatch after the checker catches it                                               | src/testing.ts:134 (checkPatch)                                                                       |     – |     0 | medium   |
| D25 | Checking a patch can throw on a valid subject with a function property                                      | src/testing.ts:110 (checkPatch)                                                                       |     – |     0 | medium   |
| D26 | The checker can miss differing or mutated Map state                                                         | src/testing.ts:135 (checkPatch)                                                                       |     – |     0 | medium   |
| D27 | The checker discards kept state between step and at                                                         | src/testing.ts:105 (checkPatch)                                                                       |     – |     0 | medium   |
| D28 | The synthetic step setting always reports elapsed zero                                                      | src/testing.ts:105 (checkPatch)                                                                       |     – |     0 | medium   |
| D29 | The checker rejects packed state that the patch contract allows                                             | src/testing.ts:146 (checkPatch)                                                                       |     – |     0 | medium   |
| D30 | A shallow state clone passes despite sharing nested mutable state                                           | src/testing.ts:139 (checkPatch)                                                                       |     – |     0 | medium   |
| D31 | The checker accepts a clone that mutates its source before copying                                          | src/testing.ts:138 (checkPatch)                                                                       |     – |     0 | medium   |
| D32 | Infinite step counts hang the checker                                                                       | src/testing.ts:100 (checkPatch)                                                                       |     – |     0 | low      |
| D33 | checkPatch reports unchanged NaN fields as mutations.                                                       | src/testing.ts:131 (checkPatch)                                                                       |     – |     0 | medium   |
| D34 | checkPatch misses mutations and nondeterminism inside Sets.                                                 | src/testing.ts:131 (checkPatch)                                                                       |     – |     0 | medium   |
| D35 | checkPatch overflows the stack when comparing an unchanged cyclic subject.                                  | src/testing.ts:131 (checkPatch)                                                                       |     – |     0 | medium   |
| D36 | checkPatch can accept a pack callback that overwrites live state.                                           | src/testing.ts:138 (checkPatch)                                                                       |     3 |     1 | medium   |
| D37 | The patch checker flags a write to a declared numeric channel as undeclared.                                | src/testing.ts:124 (checkPatch)                                                                       |     – |     0 | low      |
| D38 | The patch checker misses mutations to Date values in the subject.                                           | src/testing.ts:131 (checkPatch)                                                                       |     – |     0 | medium   |
| D39 | checkPatch misses changes to SharedArrayBuffer contents                                                     | src/testing/deep.ts:28 (shellOf)                                                                      |     – |     0 | low      |
| D40 | checkPatch misses private state changes in class instances                                                  | src/testing/deep.ts:114 (equal)                                                                       |     1 |     2 | medium   |
| D41 | checkPatch misses changes to a subject's property descriptors                                               | src/testing/deep.ts:119 (equal)                                                                       |     2 |     1 | medium   |
| D42 | The standalone keep helper recurses where a mix would stop at the second call                               | src/testing.ts:34 (setting)                                                                           |     – |     0 | low      |
| D43 | checkPatch samples impossible phases and timestamps for endless patches                                     | src/testing.ts:138 (checkPatch)                                                                       |     – |     0 | medium   |
| D44 | checkPatch accepts a kit that rejects the patch's motion                                                    | src/testing.ts:102 (checkPatch)                                                                       |     – |     0 | medium   |
| D45 | checkPatch can throw when subject data comes from another browser realm                                     | src/testing/deep.ts:13 (typedBaseOf)                                                                  |     – |     0 | low      |
| D46 | Checking a fresh spring can make its subsequent replaces cue fail                                           | src/testing.ts:146 (checkPatch)                                                                       |     – |     0 | medium   |
| D47 | A throw at one phase erases stray-write findings from the other phases                                      | src/testing.ts:142 (checkPatch)                                                                       |     – |     0 | medium   |
| D48 | checkPatch does not exercise the default state clone                                                        | src/testing.ts:171 (checkPatch)                                                                       |     – |     0 | medium   |
| D49 | A patch with only one serialization hook can pass the checker.                                              | src/testing.ts:205 (checkPatch)                                                                       |     – |     0 | low      |
| D50 | The step determinism check misses differences in state held through setting.keep.                           | src/testing.ts:196 (checkPatch)                                                                       |     – |     0 | medium   |
| D51 | The clone comparison accepts views whose backing buffers no longer alias one another.                       | src/testing/deep.ts:115 (equal)                                                                       |     – |     0 | medium   |
| D52 | The checker can miss mutations to a Map from another realm.                                                 | src/testing/deep.ts:45 (shellOf)                                                                      |     – |     0 | low      |
| D53 | The default clone check accepts class state whose clone loses its methods.                                  | src/testing.ts:203 (checkPatch)                                                                       |     – |     0 | medium   |
| D54 | The clone check accepts distinct shared-buffer wrappers that reference the same memory.                     | src/testing/deep.ts:214 (sharedIn)                                                                    |     – |     0 | medium   |
| D55 | The setting helper allows callers to omit state and host even though its return type declares both present. | src/testing.ts:25 (setting)                                                                           |     – |     0 | medium   |
| D56 | Keyframe checking bypasses the supplied mix kit's interpolator.                                             | src/testing.ts:162 (sample)                                                                           |     2 |     1 | medium   |
| D57 | Round-trip checking can accept an unpack result that shares mutable state.                                  | src/testing.ts:264 (checkPack)                                                                        |     – |     0 | medium   |
| D58 | Snapshotting views independently can break aliasing between views of the same backing buffer.               | src/testing/deep.ts:16 (copyView)                                                                     |     – |     0 | medium   |
| D59 | Deep checks ignore changes to ordinary own properties on typed arrays.                                      | src/testing/deep.ts:29 (keysOf)                                                                       |     – |     0 | low      |
| D60 | A check with a kit accepts a wave whose depth channel is missing from writes.                               | src/testing.ts:120 (checkPatch)                                                                       |     – |     0 | medium   |
| D61 | Snapshot and equality ignore ordinary own properties attached to backing buffer objects.                    | src/testing/deep.ts:28 (keysOf), src/testing/deep.ts:114 (equal)                                      |     – |     0 | low      |
| D62 | Checking a live motion skips its initialization callbacks.                                                  | src/testing.ts:163 (checkPatch)                                                                       |     – |     0 | medium   |
| D63 | Deep comparisons overlook the contents of cross-realm Sets and buffers.                                     | src/testing/deep.ts:35 (shellOf), src/testing/deep.ts:108 (equal)                                     |     – |     0 | low      |
| D64 | The checker can report a nondeterministic step for a patch with no step callback.                           | src/testing.ts:198 (checkPatch)                                                                       |     – |     0 | low      |
| D65 | The checker misses subject mutations that are undone before it compares the subject.                        | src/testing.ts:210 (checkPatch)                                                                       |     – |     0 | medium   |
| D66 | A zero stepMs causes the checker to simulate repeated steps at the same frame.                              | src/testing.ts:149 (checkPatch)                                                                       |     – |     0 | medium   |
| D67 | checkPatch rejects callable hosts that cue accepts.                                                         | src/testing.ts:142 (checkPatch)                                                                       |     1 |     3 | medium   |
| D68 | checkPatch accepts kept values that history cannot copy.                                                    | src/testing.ts:237 (checkPatch)                                                                       |     1 |     3 | medium   |
| D69 | checkPatch misses shared state returned by a keep initializer.                                              | src/testing.ts:222 (checkPatch)                                                                       |     1 |     1 | medium   |
| D70 | checkPatch misses clone and pack callbacks that freeze their input.                                         | src/testing.ts:294 (checkClone)                                                                       |     1 |     1 | medium   |
| D71 | checkPatch accepts clones that lose a resizable buffer's growth capacity.                                   | src/testing/deep.ts:160 (shellOf)                                                                     |     1 |     2 | low      |
| D72 | checkPatch misses replacement of a subject's child with a distinct but equal object.                        | src/testing.ts:151 (checkPatch)                                                                       |     1 |     1 | medium   |
| D73 | checkPatch skips inherited enumerable writes that the mix flags.                                            | src/testing.ts:232 (checkPatch)                                                                       |     1 |     1 | low      |
| D74 | checkPatch executes keyed fallback callbacks that the mix bypasses                                          | src/testing.ts:189 (checkPatch)                                                                       |     2 |     1 | low      |
| D75 | The shared-storage probe writes a transient value into live state                                           | src/testing/deep.ts:345 (sameStorage)                                                                 |     2 |     2 | medium   |
| D76 | checkPatch misses changes to entries in a subject's weak collections                                        | src/testing/deep.ts:153 (shellOf)                                                                     |     2 |     1 | low      |
| D77 | checkPatch misses mutations to properties on a subject's callback                                           | src/testing/deep.ts:179 (snapshot)                                                                    |     2 |     1 | low      |
| D78 | checkPatch samples motions without applying the supplied channel                                            | src/testing.ts:204 (checkPatch)                                                                       |     3 |     1 | medium   |
| D79 | checkPatch misses private state lost by unpack                                                              | src/testing.ts:337 (checkPack)                                                                        |     3 |     1 | medium   |
| D80 | checkPatch accepts step runs that initialize kept owners in different orders                                | src/testing.ts:245 (checkPatch)                                                                       |     3 |     1 | medium   |
| D81 | checkPatch can compare deltas from different valid starting states                                          | src/testing.ts:234 (checkPatch)                                                                       |     3 |     1 | medium   |
| D82 | Custom clones can share mutable callable state without a diagnostic                                         | src/testing/deep.ts:376 (sharedIn)                                                                    |     3 |     1 | medium   |
| D83 | checkPatch accepts packed data that shares bytes with live state                                            | src/testing.ts:327 (checkPack)                                                                        |     3 |     1 | medium   |
| D84 | The clone check treats frozen class instances with mutable private state as safe to share                   | src/testing/deep.ts:331 (inert)                                                                       |     3 |     1 | medium   |
