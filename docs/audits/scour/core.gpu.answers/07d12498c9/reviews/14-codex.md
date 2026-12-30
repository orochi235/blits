## GPU meeting history grows without bound while a mix stays paused
- where: src/gpu/met.ts:19 (keep)
- scenario: Give a GPU mix a finite in-memory history window, fold a looping spring at a frame, then advance once, set the mix rate to 0, and keep syncing and folding at successive host timestamps. The earlier mix-time frame stays seekable, so `oldestFrame` stays there, while `Frames.push` removes expired frames inside the paused run. `keep` still appends a meeting for each successive frame and removes only a prefix before the oldest frame. The active voice accumulates one meeting per paused frame indefinitely even though the transport retains only a bounded window of the paused run.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pruning ignores interior frame eviction
- confidence: sure

## GPU target history retains every object subject removed from registration
- where: src/gpu/answers.ts:212 (Answers.record)
- scenario: Keep an unnamed looping shader voice with a target alive on a mix with finite history. Repeatedly replace its GPU registration with fresh objects, fold, and let the old objects go out of scope, relying on the documented weak lifetime for object subjects. Each successful fold inserts the object itself into `known.runs`. Re-registering leaves that run open, and the sweep only considers subjects with closed runs. Even after the old frames expire, the loop keeps every prior object alive.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: open answer histories hold object keys strongly
- confidence: sure

## Re-registering a subject hides its earlier GPU meeting after a seek
- where: src/gpu/met.ts:73 (Met constructor)
- scenario: Fold an unnamed spring for A and save that frame. Remove A from the GPU registration, register it again, and fold a later frame. Seek to the saved frame and call the spring's untimed `read(A)` before drawing another GPU frame, such as in a seek listener. The earlier fold mark survives the rewind, but the newer `joined` entry still blocks it. The read loses the voice clock for a subject the GPU had already met at the restored frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: registration join markers are never rewound
- confidence: sure

## A revived motion subject inherits its pre-fade GPU meeting before it is read again
- where: src/gpu/met.ts:69 (Met constructor)
- scenario: Fold a named spring for an object subject, fade that subject out with `handle.fade({ subject, over: 0 })`, and bring it back with `spring.to(subject, value)`. The retarget removes the parting and queues a change, so an untimed `spring.read(subject)` before the next fold has a motion slot to read. The GPU hook now accepts the old voice-wide meeting and supplies its clock. The CPU path has no subject record until the next probe and the untimed read returns undefined. The revived lifetime should require a fresh meeting on either path.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: design
- cause: the meeting mark survives a subject's parting and revival
- confidence: likely

## Files read

src/gpu/answers.ts
src/gpu/hosted.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 4 findings, files read: 4 -->
