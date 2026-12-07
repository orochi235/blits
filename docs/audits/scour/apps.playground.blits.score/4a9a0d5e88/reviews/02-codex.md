## The anchor preset can pick a voice the anchor cannot resolve
- where: apps/playground/src/blits/groups.ts:39 (waitableOf)
- scenario: Put the first voice of a score inside an owner and edit a top-level voice on the same score. The insertion menu uses the owned voice for “start after it ends.” That plain name only searches the top-level voice's siblings, so the preset leaves it waiting even when there is an eligible sibling later in the list.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: preset matching ignores sibling scope
- confidence: sure

## An owner cycle through an empty group ID passes validation and disappears from the score
- where: apps/playground/src/blits/groups.ts:52 (treeFault)
- scenario: Import groups with IDs "" and "g", each naming the other as its owner. The loader accepts string IDs including "", and the unknown-owner check finds both groups. The cycle walk stops at the empty-string owner, while rowsOf attaches both groups to each other and emits neither from the root. The same falsy check in ancestorsOf also misses ancestors beyond an empty ID.
- evidence: read
- severity: low
- fix:
- size: line
- cause: empty ID treated as missing in owner walks
- confidence: sure

## A group cannot leave a span and become an owner in the same edit
- where: apps/playground/src/blits/groupEdits.ts:117 (setGroup)
- scenario: Apply setGroup to a nested span with kind changed to owner and its parent cleared. The final top-level owner is valid, but the recursive kind edit validates it against its old span parent and rejects the whole edit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: validates an intermediate parent and kind combination
- confidence: sure

## Level renaming allows duplicate displayed names after importing padded names
- where: apps/playground/src/blits/edit.ts:104 (nameFree)
- scenario: Import a saved level named " gain " and a second level named "amount". The loader accepts the padded name. Rename "amount" to "gain" and the edit succeeds because it compares the trimmed new name with the untrimmed existing name. Reloading the resulting composition fails levelsOk when it trims " gain " and finds "gain".
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inconsistent name normalization
- confidence: sure

## Dragging a clip under a reverse owner uses the wrong starting point
- where: apps/playground/src/blits/score.ts:225 (startOf)
- scenario: An owner starts at 50 ms at rate −1 and seeks to 700 ms. Its child starts at owner time 100 ms and has a 400 ms pass. The clip is drawn from 250 ms to 650 ms. Moving its left edge to 260 ms computes 100 + (260 − 650) × −1 = 490 ms for the child's new start. An unclipped 10 ms move right should change the local start to 90 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: uses the blits start mark instead of the drawn clip start
- confidence: sure

## Score clips ignore an explicit out or end time from the build
- where: apps/playground/src/blits/score.ts:89 (clipsOf)
- scenario: Give a 1,000 ms voice starting at zero an end placement at 400 ms and open the score. Its handle ends at 400 ms, but the score still draws the full 1,000 ms pass and uses its end for links. The placement handoff uses the built end only to detect skipped clips.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: rendering derives the end from passes and drops the placed end
- confidence: sure

## Score links attach built-in in, coast, and out marks to the wrong time
- where: apps/playground/src/blits/score.ts:17 (innerMark)
- scenario: The marks and hits preset's reply waits for the lead's coast. With a nonzero fade-out, coast and end occur at different times. The score strips the coast mark from the link and draws it to the lead's right edge. An in mark after a nonzero fade-in similarly draws at the left edge.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/blits/scoreHeaders.ts, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: design
- cause: link geometry collapses five distinct marks to two edges
- confidence: sure

## Linking to a fellow blend member creates a self-wait
- where: apps/playground/src/blits/score.ts:201 (edited)
- scenario: Blend voices A and B and drag a start link from A to B. The link passes sibling validation. applyEdit copies A's new anchor to the whole blend via syncBlend, giving B an anchor that waits for B. The resulting blend cannot cue as edited.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: link validation ignores the members that inherit a shared anchor
- confidence: sure

## Empty-string query tags are discarded by the score's plain-name shortcut
- where: apps/playground/src/blits/score.ts:34 (targetOf)
- scenario: Anchor a voice with {"after":{"name":"intro","tag":""}} and give intro no tags. The engine treats the empty string as a required tag and cannot use intro. The score draws a direct dependency on intro because the shortcut treats the empty tag as an absent field. Timing uses the same shortcut and draws the same false dependency.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/timing.ts
- size: line
- cause: presence checks use truthiness for string filters
- confidence: sure

## Score link styling for a repeated target depends on branch order
- where: apps/playground/src/blits/score.ts:145 (joinedLinks)
- scenario: Use all of [after A, any of [after A, after B]]. Reverse the order of the two all entries. A remains required in both forms, but its link flips from all to any because the first path to the target wins.
- evidence: read
- severity: low
- fix:
- size: function
- cause: first-path deduplication drops a required path
- confidence: sure

## Timing drops a dependency when imported IDs collide in its edge keys
- where: apps/playground/src/blits/timing.ts:70 (Builder.edge)
- scenario: Import two start joins for voices with IDs "c" and "b:start->join:c". Give the first an after branch pointing at voice ID "a->join:b:start" and the second an after branch pointing at voice ID "a". Both branch edges get the key "voice:a->join:b:start->join:c:start:after", so the second join loses its branch.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unescaped concatenated edge keys
- confidence: sure

## Timing merges same-name host marks from different scores
- where: apps/playground/src/blits/timing.ts:74 (Builder.mark)
- scenario: Announce "beat" on score A at 300 ms and on score B at 900 ms. Give a voice on each score a plain-name anchor to "beat". The engine uses the announcement on each voice's own score. Timing draws one node with the first announcement's timestamp for both, and its live view treats hearing the A mark as hearing the B mark.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: announced mark identity keeps only the name
- confidence: sure

## Timing omits announcements that answer tag queries
- where: apps/playground/src/blits/timing.ts:94 (Builder.source)
- scenario: Announce a top-level mark tagged "beat" and give another top-level voice a start anchor with {"with":{"tag":"beat"}} on the same score. With no tagged voices, blits starts the asker at the announcement, but Timing shows "no voice yet" and no incoming dependency. The same query inside a join has no source to light when the mark arrives.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: query candidates exclude host announcements
- confidence: sure

## Timing and score query links skip matching owners and spans
- where: apps/playground/src/blits/timing.ts:94 (Builder.source)
- scenario: Tag a top-level span "intro", then make a top-level voice wait for {"after":{"tag":"intro"}}. The span is a cued handle carrying that tag and can answer the engine query, but Timing shows no candidates and the score draws no link.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: query matching scans only leaf voices
- confidence: sure

## Timing lights a query inside a join when a candidate the resolver did not pick passes
- where: apps/playground/src/blits/timing.ts:286 (lit)
- scenario: Cue two voices tagged "lead" in order, with the first finishing at 2,000 ms and the second at 500 ms. Put an after query with resolver "first" inside an all anchor. At 600 ms, the Timing branch into the join shows met because the second candidate ended. The anchor still waits for the first cued lead to end.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: query status uses any candidate for every resolver
- confidence: sure

## Timing marks in as reached while fade-in is still running
- where: apps/playground/src/blits/timing.ts:263 (PAST)
- scenario: Give a voice a 400 ms fade-in and anchor another voice's in mark so the second voice also begins its fade before it reaches that mark. During the fade, blits reports live, and Timing shows the edge that places in as met. Waiting on in inside a join also lights at start even though blits exposes in at the end of the fade.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: uses coarse voice state for distinct mark times
- confidence: sure

## Timing marks coast as unreached during a live voice's explicit tail
- where: apps/playground/src/blits/timing.ts:266 (PAST)
- scenario: A voice finishing its finite passes before its explicitly placed out time has reached coast while it can still be live. A branch inside a join waiting on that coast stays unlit until the source freezes, fades, or ends, even when blits has already used the coast time.
- evidence: read
- severity: low
- fix:
- size: design
- cause: uses voice phase instead of coast time
- confidence: likely

## Timing draws an end dependency when a queue fit overlaps its children
- where: apps/playground/src/blits/timing.ts:201 (timingOf)
- scenario: Put two 1,000 ms voices in a queue span with a 1,500 ms budget, a condense fit, and overlap allowed for the second voice. The fit starts the second about 500 ms into the first. Timing still draws a dashed edge labeled "then" from the first child's end, and lights that edge when the second starts while the first is still playing.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: span dependencies use configured order without the applied fit
- confidence: sure

## A fresh score role can activate an unused saved blend
- where: apps/playground/src/blits/score.ts:164 (freshRole)
- scenario: Load a composition with two ungrouped voices and a saved blends entry for "group 1" that no voice currently uses. Drag one clip onto the other's label. Score allocates "group 1" as if it were unused, then syncBlend activates the saved signal and copies shared fields onto both voices.
- evidence: read
- severity: low
- fix:
- size: line
- cause: role allocation ignores existing blend keys
- confidence: sure

## Files read

apps/playground/src/blits/edit.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/groups.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/timing.ts

<!-- done: 19 findings, files read: 6 -->
