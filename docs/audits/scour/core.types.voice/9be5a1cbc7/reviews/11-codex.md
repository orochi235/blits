## A nested span has one priority for two independent decisions
- where: src/types/voice.ts:422 (SpanSpec.priority)
- scenario: Give a nested span a strong internal budget so it trims its own weak children, but let its parent treat the nested span's length as weak compared with siblings. The only priority field drives both decisions: Fitting uses it for the inner budget, and the parent fit uses it for the child claim. Setting it to weak changes the internal spill behavior, and setting it to strong changes how the parent treats the child.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: child strength and budget strength share one field
- confidence: sure

## Widening an owner handle permits a fade that throws
- where: src/types/voice.ts:469 (OwnerHandle.fade)
- scenario: Keep the results of cue and owns in a Handle<string>[] and call fade({ at: 'rest' }) on each handle. OwnerHandle extends Handle and TypeScript accepts the narrower method through method bivariance. The call throws on the owner, as fadeVoice refuses rest fades on owners.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: design
- cause: owner narrows a method on its base type
- confidence: sure

## A subject fade is silently dropped once a whole-voice fade starts
- where: src/types/voice.ts:599 (Handle.fade)
- scenario: Start a 500 ms fade on a looping two-subject voice. On a frame 100 ms later, call fade({ subject: first, over: 0 }). The first subject keeps contributing through the whole-voice ramp because fadeVoice skips the subject branch while the state is fading. The handle explicitly promises that subject fades can start during an existing whole-voice fade.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: whole-voice fading state suppresses the independent subject fade
- confidence: sure

## Rest fades accept a ramp duration and ignore it
- where: src/types/voice.ts:508 (VoiceFade.over)
- scenario: Call fade({ at: 'rest', deadline: 200, over: 100 }) on a looping voice in motion. The documented ramp suggests a gradual exit. The rest branch of envelope applies no ramp, and the deadline path retires the voice immediately at 200 ms, even if it is still contributing.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/mix/move.ts, src/engine/time/clock.ts
- size: design
- cause: rest fade shares a ramp option with timed fades despite using a separate removal path
- confidence: sure

## A projected frame calls its finder for each subject
- where: src/types/voice.ts:78 (Finder.find)
- scenario: Create a bounded signal voice whose finder walks a spatial index, project a timestamp, and probe a hundred placed subjects in that projection. The live path reuses the frame's indices, but the projecting branch of inBound allocates a fresh array and reruns find for each subject. The one-call-per-frame guarantee is what lets a caller afford a spatial query in find.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/bound.ts
- size: function
- cause: projection bypasses the frame's finder cache
- confidence: sure

## A tape branch timestamp can differ from the host time promised by its type
- where: src/types/history.ts:143 (TapeBranch.timestamp)
- scenario: Record several calls after a sync at host time 100 and seek to a branch point between those calls. A future beginning with the second call has a tape timestamp strictly above 100 because Stamps.mint advances equal timestamps. With a tape lacking idAt, a sibling collision can also move the timestamp of a new branch. A host using the field to associate a branch with its originating frame needs to know it is the tape's ordering stamp.
- evidence: read
- severity: low
- fix: src/types/history.ts
- size: line
- cause: branch documentation describes host time instead of the recorded ordering stamp
- confidence: sure

## Instant spill cannot skip an arc child even when it is weaker than its span
- where: src/types/voice.ts:440 (SpanSpec.spill)
- scenario: Put a finite 500 ms arc under a strong span with a 200 ms budget, default child rate hints, and spill: 'instant'. The fitter identifies the weak arc for spill, then clears its skip flag because the arc is an owner. The arc plays past the budget even though the documented policy says every weaker child jumps to its end. SpanHints mentions an exception for nested spans, but gives no exception for arcs.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: the applied plan exempts owner-backed children from the advertised spill policy
- confidence: sure

## Subject fade options silently accept a scheduled start
- where: src/types/voice.ts:531 (SubjectFade)
- scenario: Build const fade = { subject: 'lead', at: 500, over: 100 } and pass fade to a Handle<string>. TypeScript accepts the variable as SubjectFade. When called at mix time 100, fadeVoice selects the subject path and begins the ramp at 100, discarding at. The two options should either work together or the type should reject the combination.
- evidence: read
- severity: medium
- fix: src/types/voice.ts
- size: design
- cause: only the whole-voice fade variants exclude the competing variant's fields
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts
<!-- done: 8 findings, files read: 2 -->
