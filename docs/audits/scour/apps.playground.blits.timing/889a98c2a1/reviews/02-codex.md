## Score links can point to a failed clip when a valid target has the same name
- where: apps/playground/src/blits/score.ts:132 (clipsOf)
- scenario: Put two clips named "intro" in that order, give the first invalid stagger code, and set a third clip to start after "intro". Playback cues the second intro and waits for its end, while the score draws the arrow to the failed first intro.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: direct links select from the raw composition
- confidence: sure

## Score joins continue to link to voices that failed to compile
- where: apps/playground/src/blits/score.ts:151 (joinedLinks)
- scenario: Set a start anchor to a tagged query and make one of two matching voices fail compilation. The score still draws a dependency to the failed voice, although playback and the Timing tab exclude it from the candidates.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: score builds its timing graph without the build's fault set
- confidence: sure

## Joined score links disappear for imported IDs containing line breaks
- where: apps/playground/src/blits/score.ts:160 (joinedLinks)
- scenario: Import a voice whose ID contains a newline and whose tag is "lead", and set another voice to start after an all join that selects that tag. The loader accepts the ID and Timing has the source, but the score drops the link because the regular expression cannot consume the newline.
- evidence: read
- severity: low
- fix:
- size: line
- cause: dot-based parsing of unrestricted ID text
- confidence: sure

## Score links for in and out anchors attach to the clip boundaries
- where: apps/playground/src/blits/score.ts:130 (clipsOf), apps/playground/src/blits/score.ts:184 (joinedLinks)
- scenario: Give a voice a 200 ms fade-in and anchor its in mark to another voice's start at 500 ms. The voice starts at 300 ms and the score connects 300 ms to 500 ms, although the constrained marks coincide at 500 ms. An out anchor similarly connects from the end after the fade-out.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/link.ts
- size: design
- cause: dependent endpoints encode only clip edges
- confidence: sure

## Timing shows a fixed queue for custom fits that overlap without a budget
- where: apps/playground/src/blits/timing.ts:143 (timingOf)
- scenario: Leave a queue span's duration blank, allow overlap on its second child, and give it a code fit that returns the incoming plan with share set to 0.5. Playback starts the second child halfway through the first. Timing shows an unconditional "then" edge waiting on the first child's out.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: possible overlap is gated on an explicit duration even for custom fits
- confidence: sure

## Timing omits live announcements from resolver candidates
- where: apps/playground/src/blits/timingBuilder.ts:90 (Builder.source)
- scenario: Give a waiting voice a start anchor with an explicit last resolver for "beat" and no saved announcements. Press "announce now" for beat while playback is running. The voice starts, but the query node still says "no voice yet" and has no incoming edge for the announcement.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts, apps/playground/src/app/TimingPanel.tsx, apps/playground/src/app/BothPanel.tsx
- size: design
- cause: candidates are frozen to the composition's announcements
- confidence: sure

## A live announcement can light a different scheduled mark's edge
- where: apps/playground/src/blits/timingLive.ts:40 (liveOf)
- scenario: Schedule "beat" at 2000 ms and have a join wait on it. Announce "beat" live at 500 ms. The scheduled node retains its 2000 ms label and rank zero, but its edge uses the new rank-zero timestamp of 500 ms and lights under the old label.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingBuilder.ts
- size: design
- cause: static time rank is used as an identity in a changing list
- confidence: sure

## Latest query edges stay dark after playback answers from a known candidate
- where: apps/playground/src/blits/timingLive.ts:115 (lit)
- scenario: Tag two voices "lead". One starts at 100 ms and the other waits for an unannounced mark. A third starts at an all join containing a query for the latest lead start. The engine's Pick returns 100 ms and the third voice starts, while the query-to-join edge remains dark waiting for the second lead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: diagram requires every candidate to have passed while Pick uses the latest known time
- confidence: sure

## Nested join edges apply offsets in host milliseconds under a scaled clock
- where: apps/playground/src/blits/timingLive.ts:98 (lit)
- scenario: Put two voices in an owner running at rate 2. Have one start at owner time 200 and the other's outer all contain an inner all that waits for the first voice's start plus 100. Playback answers at host time 150, but the inner join edge waits until host time 200.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timing.ts, apps/playground/src/blits/timingBuilder.ts
- size: design
- cause: offset is added after converting the source time to host time
- confidence: sure

## Nested any edges light before an unknown alternative can be ruled out
- where: apps/playground/src/blits/timingLive.ts:102 (lit)
- scenario: Put an any inside an all, with one any member at an announced mark at 100 ms and the other 500 ms before a host mark that has yet to be announced. At 200 ms the inner edge lights from the known 100 ms answer. The engine still waits because the unknown alternative could answer before 100 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: any display omits the engine's lower bound for unknown members
- confidence: sure

## Next out-anchor edges can light from a candidate that playback has moved past
- where: apps/playground/src/blits/timingLive.ts:125 (lit)
- scenario: A looping voice starts at 0 and has an out anchor containing an all with a next query, plus 500 ms. Give the query matching announcements at 100 and 1000 ms. At 300 ms the query-to-join edge uses the 100 ms announcement because it searches from the voice's start. Playback searches from current mix time while placing the live voice's out and uses the 1000 ms announcement instead.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingBuilder.ts
- size: design
- cause: the query uses the asker's start as a permanent cutoff regardless of placement slot
- confidence: sure

## Dragging a voice into a blend can copy a self-dependent anchor onto it
- where: apps/playground/src/blits/score.ts:264 (applyEdit)
- scenario: Create a blend whose shared start is after a separate clip named "intro", then drag intro into that blend. The edit copies the blend's anchor onto intro, making intro wait for its own end. The resulting blend fails to cue.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: regrouping synchronizes blend fields without checking the resulting placement
- confidence: sure

## Files read

apps/playground/src/blits/groups.ts
apps/playground/src/blits/markNode.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/timingLive.ts

<!-- done: 12 findings, files read: 6 -->
