## An ungridded paused mix reports an immediate next sample
- where: src/types/mix.ts:420 (Mix.next)
- scenario: Sync an ordinary ungridded mix, set its rate to 0, and call next with the current host timestamp. The documented paused result is Infinity even without a grid. With neither grid line allocated, nextStepAt returns the timestamp immediately, so a scheduler using the documented return value keeps requesting frames.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: gridless shortcut bypasses the paused clock
- confidence: sure

## An explicit open hold loops the active patch even without a numeric hold
- where: src/types/arc.ts:86 (ArcSpec.hold)
- scenario: Cue an arc with hold: 'open' and a 100 ms active keys patch that goes from 0 to 1, leaving loop unset. The docs attribute implicit looping to a numeric hold and describe the open hold only as playing until release. cueArc sets child.loop for any explicit hold, so at 150 ms the active patch is halfway through a second pass. The docs should state when an open hold loops and how to hold the last frame instead.
- evidence: read
- severity: low
- fix:
- size: line
- cause: implicit looping documented only for numeric holds
- confidence: sure

## Arc parts accept a paging descriptor that can never page them
- where: src/types/arc.ts:30 (ArcFields)
- scenario: Refactor a standalone voice that uses as with history.store and history.revive into an arc's active part, keeping its existing spec. The inherited as field still typechecks and is passed through cue validation, but pageable in src/engine/voice/gone/revive.ts requires owner === null and cueParts gives every part an owner. The descriptor is accepted and never used. The part type should exclude it, as BlendSpec already does for blend members.
- evidence: read
- severity: low
- fix:
- size: design
- cause: paging descriptor inherited from standalone voices
- confidence: sure

## A narrow arc patch can typecheck against the wrong subjects
- where: src/types/arc.ts:23 (ArcVoice)
- scenario: In a mix of text and icon subjects, use patch<TextSubject, Pose> for an active part that reads subject.text.length. Give that part an array of icon subjects in subjects, for example by copying a neighboring part's list. Limited accepts the patch through the bivariant Patch method and checks the list separately against the mix's full subject union. A probe for an icon then calls the text patch and throws. The part type should couple the patch's subject type to its list or narrowing predicate, as Mix.cue's narrow overload does.
- evidence: read
- severity: medium
- fix: src/types/mix.ts
- size: design
- cause: bivariant patch and independently typed subject limit
- confidence: sure

## Release without an exit can still wait for the enter to finish
- where: src/types/arc.ts:108 (ArcHandle.release)
- scenario: Cue a 300 ms enter with hold: 'open' and no exit. Sync to 100 ms and release. The final sentence promises departure at release, but release in src/engine/marks/arcs.ts sets the end to max(enter, local) for this case, so done remains pending until the enter ends at 300 ms. The no-exit sentence should preserve the documented enter minimum.
- evidence: read
- severity: low
- fix:
- size: line
- cause: no-exit shortcut in docs omits the enter minimum
- confidence: sure

## The advertised blend role cannot be used for a role probe
- where: src/types/mix.ts:267 (Mix.blend)
- scenario: A host cues alternatives with blend and wants to isolate their combined pose from another voice using probe's documented role option. The blend docs describe its group as one role, but the group uses a private key and has no string role name a host can pass. Even the generated blend:<first id> string does not select this group. Document that its folding group is private.
- evidence: read
- severity: low
- fix:
- size: line
- cause: public role wording for a private blend group
- confidence: sure

## Fading an open arc fixes out and end without a release
- where: src/types/mix.ts:334 (Mix.arc)
- scenario: Cue an arc with hold: 'open', sync to 200 ms during active, then call fade({ over: 50 }) on the arc handle without releasing. marks reports out at 200 and end at 250, as test/arc.test.ts explicitly expects. A caller waiting for release before considering either mark known would miss both. The docs should distinguish the natural marks of an open hold from the marks fixed by a fade.
- evidence: read
- severity: low
- fix:
- size: line
- cause: natural open-hold rule stated for fades too
- confidence: sure

## The projection docs overstate how much current reduced motion controls a past read
- where: src/types/mix.ts:485 (Mix.project)
- scenario: Play a blended arc through one of its part boundaries with reduced motion enabled, turn reduced motion off, and project back across that boundary with history. The docs say reduced motion is unrecorded and the projection uses the current answer. Arc handoff instead consults the recorded reduction transitions for an already sampled boundary, per the arc behavior in docs/decisions.md. A host cannot use a change to reduce to preview those past handoffs as if reduced motion had been off.
- evidence: read
- severity: low
- fix:
- size: line
- cause: projection documentation omits recorded arc boundaries
- confidence: sure

## Files read
src/types/arc.ts
src/types/mix.ts
<!-- done: 8 findings, files read: 2 -->
