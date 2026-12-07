## ArcSpec accepts owner remaps that every arc rejects
- where: src/types/arc.ts:46 (ArcSpec)
- scenario: Pass a valid owner remap, such as a forward window from 0 to 100 ms, on an arc with an active part. TypeScript accepts the spec, but cueArc throws before creating the arc.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: ArcSpec inherits OwnerSpec.remap even though cueArc forbids it
- confidence: sure

## The documented arc in mark ignores a longer owner fade
- where: src/types/arc.ts:47 (ArcSpec.enter)
- scenario: Cue an arc at 0 with a 100 ms enter and a 300 ms owner fade-in, then anchor another voice to its in mark. The anchor resolves at 300 ms because arcMark takes the later of the enter boundary and the fade-in end. The type documents the enter boundary at 100 ms.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the mark description omits the owner fade-in bound
- confidence: sure

## A lone motion in a role can report the documented peer-only lane reason
- where: src/types/outline.ts:105 (OffLane)
- scenario: Put one motion writing a sum channel in a role and probe it. Its outline can report why: 'role' even though no other member exists. unfit assigns that reason directly to a motion with a role.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the lane reason describes only propagation to role peers
- confidence: sure

## Numeric placements under owners use owner time
- where: src/types/place.ts:57 (Placement)
- scenario: Start an owner at host time 1000, then cue its child with anchor: { start: 200 }. The child starts at host time 1200 at unit rates. The type calls 200 a host timestamp, but resolve returns numeric anchors unchanged for owned voices.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the clock description omits owned placements
- confidence: sure

## The hit range follows the remapped pass and excludes its endpoint
- where: src/types/place.ts:106 (Hit.at)
- scenario: Use a 100 ms patch remapped to a 50 ms pass. A hit at 75 ms falls within the documented patch duration but cue rejects it. A hit at exactly 50 ms is also rejected because the pass interval is half-open.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the documented bound names Patch.duration instead of the actual pass length
- confidence: sure

## Canceling a booker inside take leaves that call's future booking scheduled
- where: src/types/place.ts:185 (Booker.cancel)
- scenario: In take for a future audio hit, schedule it, cancel the booker, and return the scheduled hit's cancellation handle. Book.cancel clears the booking while its taken field is still undefined, then sync stores the returned handle only on the detached booking. The scheduled hit survives despite the promise to cancel every future booking.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: cancellation runs before take returns its handle
- confidence: sure

## A KindCue accepts length and end together even though play rejects both
- where: src/types/show.ts:65 (KindCue.length)
- scenario: Pass a typed show containing { kind: 'move', length: 500, end: 800 }. It type-checks even though play rejects it before calling the kind. The declared shape does not encode the documented mutual exclusion.
- evidence: read
- severity: low
- fix:
- size: design
- cause: incompatible timing options are independent optional fields
- confidence: sure

## Kind cue lengths can outlast their actual voices
- where: src/types/show.ts:61 (KindCue.length)
- scenario: Give a cue length 1000 and fade.out 100, and use a kind returning a fixed 200 ms one-pass patch. play gives the voice an anchored fade at 900, but visitOne fades it at its natural end at 200 and retires it at 300. The documented fade end is 1000. The same happens when the length comes from Show.duration.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the duration contract describes an exact end where the implementation supplies an upper bound
- confidence: sure

## Kind voices can supply a fallback fade at runtime but the factory type hides it
- where: src/types/show.ts:131 (KindVoice)
- scenario: A kind that returns a typed layer array cannot declare a default fade on one layer even when its KindCue omits fade. playKind spreads the layer spec into the actual cue and overrides fade only when the show supplies one, so the option works at runtime. KindVoice inherits the ArcVoice restriction that excludes fade for arc pieces.
- evidence: read
- severity: low
- fix: src/show.ts
- size: design
- cause: kind cues and arc pieces share a voice type despite different fade handling
- confidence: sure

## ShowHandle erases the release method on arc cues
- where: src/types/show.ts:167 (ShowHandle.cues)
- scenario: Play a show whose first cue is an arc with hold: 'open'. Its first returned slot contains an ArcHandle, but a TypeScript caller cannot call showHandle.cues[0]?.[0]?.release() through the public type. The caller must assert the type even when it knows the cue is an arc.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: design
- cause: every cue result is exposed as an array of base handles
- confidence: sure

## A kind cue anchored to the next mark can outlive its requested length
- where: src/types/show.ts:61 (KindCue.length)
- scenario: Within one show, name two cues "beat" at 100 and 300 ms. Start a third cue on the next "beat" start with length 100 and use a patch long enough to reach either candidate end. Sync at 100 to start the third cue, then at 150. Its start stays at 100, but its end anchor switches from 200 to 400 when the next resolver advances to the second beat. The documented end is 200.
- evidence: read
- severity: medium
- fix: src/show.ts, src/engine/time/place.ts
- size: design
- cause: a relative end re-resolves its own copy of the start query after the start is fixed
- confidence: sure

## Non-finite show numbers lose their meaning when serialized
- where: src/types/show.ts:119 (Show)
- scenario: Put a computed numeric level of Infinity in a kind cue's params. It satisfies Json and the kind receives Infinity during direct playback. After the promised JSON round trip, the same kind receives null.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the JSON-safe contract includes all JavaScript numbers
- confidence: sure

## Remapped arc parts use the remap length for their default duration
- where: src/types/arc.ts:26 (ArcVoice.duration)
- scenario: Give enter a 100 ms patch and a remap length of 300 ms, leaving duration unset. The arc hands over to active at 300 ms because lengthOf uses the remapped pass length. The documented patch-duration calculation gives 100 ms.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the duration documentation omits remapped passes
- confidence: sure

## An unresolved end anchor does not keep a voice pending
- where: src/types/place.ts:58 (Placement)
- scenario: Cue a finite patch with anchor: { start: 0, end: { after: 'later' } } while no voice named 'later' exists. Start resolves and the patch plays while the end is still unknown. Only a start or in anchor makes the voice wait pending, despite the general statement about unresolved anchors.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the pending rule does not distinguish start and end placement
- confidence: sure

## An arc's coast mark can precede its played resolution
- where: src/types/place.ts:4 (Mark)
- scenario: Cue an arc with a 200 ms hold and a 100 ms exit. Its coast mark is at 200 ms, and its played promise resolves at the end of the exit at 300 ms. A host cannot use the documented equivalence to schedule work when the arc has finished playing.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the mark description omits the arc's separate exit
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts

<!-- done: 15 findings, files read: 4 -->
