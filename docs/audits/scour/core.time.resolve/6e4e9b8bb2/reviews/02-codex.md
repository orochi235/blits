## Placement rejects a voice that follows an announced mark with the same name
- where: src/engine/time/place.ts:124 (checkPlacement)
- scenario: Announce a mark named "entry", then cue a voice named "entry" with `anchor: { start: { with: 'entry' } }`. With no other voice of that name, cue throws for a self-wait even though the runtime resolver excludes the asker and can use the announced mark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cycle validation omits announced marks
- confidence: sure

## Placement walks dependencies of marks that have already been fixed
- where: src/engine/time/place.ts:137 (checkPlacement)
- scenario: Announce "b" at 100, cue voice "a" with `start: { with: 'b' }` in its placement, then sync until "a" has begun. Cue voice "b" with `start: { with: 'a' }` in its placement. Validation follows "a"'s original anchor back to the new voice and throws, although "a"'s start is fixed and can place "b" immediately.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dependency traversal ignores voice state and fixed marks
- confidence: sure

## An unrelated mix's departed voice can hide a self-wait
- where: src/engine/time/place.ts:97 (checkPlacement)
- scenario: Put two mixes on one transport, let an unscored root voice named "entry" leave the first, then cue an unscored "entry" on the second with its start anchored to "entry". The departed voice satisfies validation across the transport, but the unqualified query only searches the second mix and the new voice waits indefinitely.
- evidence: read
- severity: low
- fix:
- size: line
- cause: departed validation ignores the asker's mix for an unqualified query
- confidence: sure

## A pending voice keeps its obsolete start when its target stops answering
- where: src/engine/time/place.ts:186 (place)
- scenario: At mix time 0 cue a finite voice named "lead" and a follower anchored to its coast at 200. Before 200 set the lead's rate to 0, so it has no known coast. At 200 the follower still starts from the old estimate. The placement contract says a pending follower waits when its target has no answer, while preserving the answer of a target that has left.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: unresolved and departed targets use the same no-update path
- confidence: sure

## A cross-mix follower can begin at a start its target moves in the same sync
- where: src/engine/time/place.ts:177 (place)
- scenario: Join mix A before mix B on a transport. Announce "beat" on score "s" at 100, cue B's "lead" on that score with its start anchored to "beat", then cue A's follower with a cross-mix anchor to the lead's start. Before syncing at 100 announce a newer "beat" at 300. A places and begins its follower at the old 100 before B places the lead at 300. The two should start together at 300 regardless of mix order.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/mix/move.ts
- size: design
- cause: placement settles only the current mix before starting its voices
- confidence: sure

## A join reuses an answer from a live target that has lost its mark
- where: src/engine/time/resolve.ts:106 (member)
- scenario: An `all` join sees the predicted coast of "lead" at 200 while its second member waits for "go". Before 200 pause the lead with its handle's rate, then announce "go" at 300. The lead has no known coast, but the join supplies its cached 200 and starts at 300. A saved answer is meant to cover a target that left.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: member fallback does not distinguish a missing mark from a departed target
- confidence: sure

## A seek and branch preserve join answers from discarded announcements
- where: src/engine/time/resolve.ts:106 (member)
- scenario: With a tape, cue a voice with an `all` join on two names and sync before either is announced. In a later frame announce both with future timestamps and sync to cache the answers. Seek to the earlier frame and make a cue to branch the tape. The restored announcement list omits both names, but advancing to the cached times can start the voice without either announcement.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/history/seek/seek.ts
- size: design
- cause: cached join answers carry no frame and survive control restoration
- confidence: likely

## An unknown nested all member holds an any join open past its earliest possible answer
- where: src/engine/time/resolve.ts:88 (leadOf)
- scenario: At time 0, make an `any` join with one announced result at 100 and an `all` member of two unannounced marks offset by 0 and +500. Under the resolver's lower-bound rule the nested member cannot answer earlier than 500, because it returns the later of the two times. The code uses the smaller offset and leaves the start unresolved until 100, so it cannot be seen or booked ahead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: both join kinds use a minimum lower bound
- confidence: sure

## An any join treats an upcoming announcement on a paused mix as a settled answer
- where: src/engine/time/resolve.ts:51 (resolve)
- scenario: Pause a mix at 0, announce "ready" now and "beat" for host time 500. Use an `any` start with `{ with: 'ready' }` and `{ before: 'beat', by: 100 }`. The latter returns Infinity while the mix is paused, so the join starts at 0. If the mix stays paused, the beat eventually maps to 0 and the second member answers -100. The join should wait while that earlier answer is possible.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Infinity from host-time conversion bypasses the unknown-member test
- confidence: sure

## A per-score anchor retains every matching mix it has ever read after drop
- where: src/engine/time/resolve.ts:310 (foldOf)
- scenario: Keep a long-lived anchored voice on a transport, repeatedly join a transient mix with a voice on the queried score, then drop it. The anchor keeps each old mix as a strong key and its voice lists in the fold, even once history no longer holds the mix. The cache grows with all mixes ever queried.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: strong per-mix cache entries are never evicted
- confidence: sure

## A long-lived owner accumulates an unbounded coast log without history
- where: src/engine/time/owner.ts:45 (Holding.left)
- scenario: Keep one looping child under an owner on a mix without history and repeatedly cue short finite siblings. Each sibling that finishes and leaves raises the latest coast and adds a pair to the owner's log. Nothing bounds or trims the array while the owner stays live, even though only its latest value can be used without a historical read.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: historical coast entries are appended without a retention policy
- confidence: sure

## Fading an unresolved voice before the first sync can leave it fading forever
- where: src/engine/time/now.ts:7 (nowFor)
- scenario: Before the first sync, cue a voice with a start anchored to an unannounced name and call its handle's `fade({ over: 100 })`. With no mix time or finite start, the helper returns Infinity. The fade is stamped there, the voice changes to fading so placement no longer resolves its start, and no finite sync can finish the fade or settle `done`.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: unresolved start sentinel used as a fade timestamp
- confidence: sure

## A same-name anchor is rejected even when its filters exclude the asker
- where: src/engine/time/place.ts:124 (checkPlacement)
- scenario: Cue an untagged voice named "clip" whose start is anchored to `{ with: { name: 'clip', tag: 'intro' } }`. Cue the actual tagged "clip" next. The first cue throws instead of waiting for the tagged target, even though the asker cannot match the query.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: self-wait check compares the name and score but ignores tag and writes filters
- confidence: sure

## Files read

src/engine/time/now.ts
src/engine/time/owner.ts
src/engine/time/place.ts
src/engine/time/resolve.ts

<!-- done: 13 findings, files read: 4 -->
