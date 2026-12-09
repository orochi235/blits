## Arc exit documentation says a fade skips an exit already in progress
- where: src/types/arc.ts:58 (ArcSpec.exit)
- scenario: Start a 200 ms exit and call fade 50 ms into it with a 100 ms ramp. The exit continues to supply the fading pose and the out mark stays at the exit boundary. ArcSpec.exit and ArcHandle instead promise that fading skips the exit and moves out to the fade start. A host using that contract to anchor the next cue can place it at the wrong boundary.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fade documentation omits the exit-in-progress case
- confidence: sure

## Arc release documentation promises a change too late in the hold
- where: src/types/arc.ts:80 (ArcHandle.release)
- scenario: With a 100 ms hold, a nonempty exit, no enter, and a 40 ms blend, call release at 90 ms. Exit has yet to begin, but release computes 90 + 20 ms, rejects the later boundary, and leaves the existing transition in progress. The documented condition says release does nothing once the exit has begun or the arc is fading, so it promises a fresh transition here.
- evidence: read
- severity: low
- fix:
- size: line
- cause: release documentation omits the blend lead
- confidence: sure

## Outline role documentation omits the generated role that blend members report
- where: src/types/outline.ts:51 (OutlineVoice.role)
- scenario: Cue a blend with no role or tags and call describe. The mixer gives its members a generated blend role and describe exposes it through spec.role. A graph consumer following the declared sources expects an undefined role for those members and cannot account for their grouping from the documented contract.
- evidence: read
- severity: low
- fix:
- size: line
- cause: role documentation predates generated blend roles
- confidence: sure

## Placement accepts two definitions for the same edge
- where: src/types/place.ts:126 (Placement)
- scenario: When aligning a cue to a beat, keep its existing numeric start in a spread and add an in anchor to align its full weight instead. The resulting placement typechecks, although checkPlacement throws when the cue is submitted. The same issue applies to adding an end to a placement with out. The declared variants can make each pair exclusive while still allowing one field from each pair.
- evidence: read
- severity: low
- fix: src/show.ts, src/engine/mix/describe.ts
- size: design
- cause: independent fields for mutually exclusive edges
- confidence: sure

## KindCue permits incompatible playback limits
- where: src/types/show.ts:73 (KindCue)
- scenario: Spread a reusable cue with length: 300 into a cue that sets end: { with: 'next' }, or spread a cue with end: 500 and set freeze: 'after'. Both typecheck and play rejects them before running any factory. The typed cue can encode the two documented restrictions on end.
- evidence: read
- severity: low
- fix:
- size: design
- cause: playback limits and freeze are independent optional fields
- confidence: sure

## ArcCue allows a cue with no playable piece
- where: src/types/show.ts:108 (ArcCue)
- scenario: Create an arc cue with only its name and hold while assembling a show, or give it active: [] with no other parts. It typechecks as a complete cue, then play rejects the show before calling any factories. At least one part can be required to contain a piece, while other parts can still be omitted or empty.
- evidence: read
- severity: low
- fix:
- size: design
- cause: all part fields are optional and all arrays may be empty
- confidence: sure

## Cue ease documentation promises a phase curve for endless patches
- where: src/types/show.ts:77 (KindCue.ease)
- scenario: Use the endless patch with ease from test/values/motion/show.test.ts. The declaration promises remapping for any patch except a motion, but eased returns the original patch when it has no finite positive duration and no remap window. The test confirms it stays at phase zero. Piece.ease inherits the same claim.
- evidence: read
- severity: low
- fix:
- size: line
- cause: phase documentation omits the no-window exception
- confidence: sure

## A full voice spec can carry placement or fades into an arc part
- where: src/types/arc.ts:9 (ArcVoice)
- scenario: Reuse a typed VoiceSpec for an intro patch and pass it as enter. Its anchor: { start: 200 } is accepted by structural assignment, survives the spread in cueArc, and conflicts with the start that cueArc adds. A reused spec carrying fade also typechecks and that fade survives into the part. The public type says those settings belong to the arc, but Omit only drops them from the listed properties and does not reject variables carrying them. KindVoice inherits the same hole.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: design
- cause: omitted properties are not forbidden structurally
- confidence: sure

## A hit-only take callback typechecks for a booker that also sends marks
- where: src/types/place.ts:224 (BookOptions.take)
- scenario: Pass a typed callback such as take(item: BookedHit<{ note: number }, Row>) { schedule(item.event.note); } to mix.book with a voice that has both hits and ordinary marks. TypeScript checks method parameters bivariantly, so the narrower callback is accepted even under strictFunctionTypes. At sync it also receives the start mark, which has no event, and throws when reading the note. A function-valued property can require a callback that accepts the whole union.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: method bivariance narrows a callback parameter unsafely
- confidence: sure

## Query documentation leaves announced marks out of the resolver's candidates
- where: src/types/place.ts:22 (Query)
- scenario: On a mix with a voice named reply, announce a mark also named reply later, then cue a top-level voice with after: 'reply'. The default last resolver can pick the announcement, using its one timestamp as the end. The type documents a voice-only search, and neither Query nor Anchor explains that an announcement competes for the same name and answers every mark.
- evidence: read
- severity: low
- fix:
- size: line
- cause: resolver documentation covers only voice candidates
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts
<!-- done: 10 findings, files read: 4 -->
