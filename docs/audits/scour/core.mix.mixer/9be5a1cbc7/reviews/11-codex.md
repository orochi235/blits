## A patch can drain events while the mix is being read
- where: src/engine/mix/mixer.ts:1140 (drain)
- scenario: A patch's step calls setting.send, calls the same mix's drain, then throws. The drain empties the queue and hands the callback the event from the failed step before runStep can discard it. It also consumes any older events that were waiting for the host. The callback rule requires the queue-changing drain to throw before taking any events.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing read guard on event queue mutation
- confidence: sure

## A blend can reject a member without the documented index and cause
- where: src/engine/mix/mixer.ts:910 (blend)
- scenario: Cue a blend over an explicit subject list whose stagger callback throws while preparing a member, such as when a lookup for one subject fails. The member passes checkCue, checkFitted, and checkPlaced, then cueBlend invokes the callback in namedOf outside the wrapper and throws the original error directly. The blend contract promises an error with the rejected member's zero-based member index and the original error as cause.
- evidence: read
- severity: low
- fix: src/engine/voice/cue.ts
- size: function
- cause: member error wrapper ends before member preparation
- confidence: sure

## A mix removed by a branch cut cannot project its stopped pose
- where: src/engine/mix/mixer.ts:983 (project)
- scenario: Join a mix after a taped call, seek back before that call, and make a new host call that replaces the future, as in test/engine/time/transport/has.test.ts. The branch cut detaches the mix without adding a historical drop entry. Calling mix.project(mix.now) on that retained handle selects the former transport's frame because it has history. Even with the frame still retained, the mix is neither a member nor in the historical drop list, so the projection throws instead of reading its stopped pose.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stopped projections assume every historical detachment has a drop entry
- confidence: sure

## A patch can add a mix to its transport during a read
- where: src/engine/mix/mixer.ts:680 (Mixer constructor)
- scenario: A patch callback on a mix with a shared transport constructs a second mix on the same transport, for example by lazily creating a companion animation on its first read. Construction immediately joins the new mix, changing transport membership and making it visible through transport.has while the patch is still running. The callback rule requires changes to the transport during a read to throw before changing it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing read guard when joining a shared transport
- confidence: sure

## Files read

src/engine/mix/mixer.ts

<!-- done: 4 findings, files read: 1 -->
