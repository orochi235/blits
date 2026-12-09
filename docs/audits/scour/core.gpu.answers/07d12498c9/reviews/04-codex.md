## An uncommitted GPU answer outlives a contradictory CPU meeting
- where: src/gpu/answers.ts:95 (Answers.of)
- scenario: Cue a looping shader patch with a target that reads a cell's enabled flag. Request its channel while the first kernel compiles and no stand-in can fold it, with the cell disabled. Enable the cell and probe it on the CPU before compilation finishes. The CPU records a positive target answer, but the next GPU fold reuses the cached negative candidate and installs it. The GPU omits a subject the CPU now reaches. Candidate reuse needs to account for CPU meetings since the candidate was built.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: candidate cache bypasses newer CPU records
- confidence: sure

## A seek between two folds erases the earlier GPU meeting
- where: src/gpu/met.ts:64 (Met constructor seek listener)
- scenario: In a mix with history, fold a named spring at frame A, fold it again at a later frame B, then seek back to A without ever probing that subject on the CPU. The listener deletes B's mark, which had overwritten A's. A spring change made before another GPU fold cannot recover the held clock through unheld, even though a CPU probe at A would already have met the subject.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: only the newest fold mark survives
- confidence: sure

## A seek before a GPU-only drop keeps the post-drop target answer
- where: src/gpu/answers.ts:203 (Answers.unnamed)
- scenario: Fold a looping shader voice with a target that accepts an enabled cell. Save the frame without probing on the CPU. Later drop the cell, disable it, and fold again while it remains registered. Seek to the saved frame and fold. With no restored CPU record and no target journal, the negative answer from the second meeting wins and the cell disappears from the earlier frame. The first meeting's positive answer should survive the seek.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: target cache has no history across drops
- confidence: sure

## Repeated registration of one subject can give its rows different stagger delays
- where: src/gpu/answers.ts:174 (Answers.answer)
- scenario: Register the same cell twice in the GPU subject array and cue an unnamed looping shader patch with a stagger that assigns a delay by first-seen order, as in the stagger replay tests. Both rows miss the previous-answer store, so the callback runs twice and the rows animate with different delays. A CPU probe and the installed hook use the first row's delay. Both positions represent one subject and should share one answer.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-row lookup does not memoize new answers by subject
- confidence: sure

## Seeking between two drops resurrects a subject the earlier drop released
- where: src/gpu/met.ts:61 (Met constructor seek listener)
- scenario: Fold a named spring and then call Mix.drop on its registered cell at two distinct frames without an intervening probe or GPU fold. Seek to the first drop's frame. The second drop overwrote the first marker, and seeking deletes it. The pre-drop fold is still marked, so an untimed motion read or change can get a held clock for the cell even though it had already been dropped at that frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: only the newest subject drop survives
- confidence: sure

## A revived motion subject inherits its old GPU meeting before it is read again
- where: src/gpu/met.ts:54 (Met constructor forgot hook)
- scenario: Fold a spring on the GPU, fade a cell out of its voice with over set to 0, and bring it back with a motion retarget. The revival deletes the parted flag and calls forgot, which invalidates the answer but leaves the fold's meeting mark valid for the cell. Before another probe or fold, the GPU mix can supply a held clock from that old meeting to the motion patch, while the CPU mix still has no record of the revived subject.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: subject revival clears answers without invalidating the meeting
- confidence: sure

## GPU subject rows leave a zero-weight spring's clock unstarted
- where: src/gpu/eligible.ts:53 (idle)
- scenario: Cue a named spring at numeric weight 0. In one mix fold the registered subject on the GPU, and in a CPU mix probe the same subject. The CPU links a record even though it skips sampling the spring. The GPU removes the spring from playing altogether and never marks it met. An untimed spring change after that frame gets the current voice time on the CPU and goes through the as-yet-unmet subject path on the GPU, so the changes can start at different times when the weight is raised.
- evidence: read
- severity: medium
- fix: src/gpu/met.ts, src/gpu/side.ts
- size: design
- cause: silent output is treated as absence of a subject meeting
- confidence: sure

## Dropping one subject makes a CPU probe forget another subject's GPU answer
- where: src/gpu/answers.ts:81 (Answers.forget)
- scenario: Fold a target voice on the GPU for two enabled cells without probing either on the CPU. Disable the second cell, drop the first cell, and probe the second cell before another fold. Forgetting the first cell removes the whole CPU hook, so the second cell's predicate runs again and excludes it. Only the dropped cell should be met afresh. The next GPU fold can still use the second cell's original cached yes, disagreeing with the CPU probe.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-subject invalidation removes a per-voice hook
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/eligible.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 8 findings, files read: 4 -->
