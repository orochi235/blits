## Show arc pieces retain names reserved for cues
- where: src/types/show.ts:35 (CueBase.name)
- scenario: A kind used for an arc's enter piece returns `{ patch, name: 'intro' }`, and the show also has a cue named `intro`. The documented reservation says the piece's voice loses that name. The ordinary kind path strips it, but `playArc` forwards the piece voice and `cueParts` keeps the name. `mix.describe()` exposes both under the reserved name, and a score-qualified query across owners can select the piece.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: function
- cause: cue-name reservation applied only to ordinary kind cues
- confidence: sure

## Custom animation frame timestamps are overridden by an explicit clock
- where: src/types/ticker.ts:43 (TickerOptions.raf)
- scenario: A test supplies a scripted RAF and a manually set `now` to enable grid sleeps. If the next queued callback hands over 20 while `now()` reads 21, the documented RAF contract says the mix syncs at 20. The frame uses 21 for both sync and boundary checks. The RAF option's documentation needs to say that supplying `now` replaces the callback timestamp.
- evidence: read
- severity: low
- size: line
- cause: missing clock precedence in RAF documentation
- confidence: sure

## Projection membership precondition is missing from the public type
- where: src/types/transport.ts:39 (TransportProjection.of)
- scenario: A host keeps a detached mix to display its last pose and asks a new projection of its former transport for that mix after the drop. The call typechecks, but `projectAll` has no copy for that mix at the projected time and `of` throws. The method should document that the mix must belong to the projected frame, so checking present-day membership alone does not establish whether a historical lookup will work.
- evidence: read
- severity: low
- size: line
- cause: missing projected-membership precondition
- confidence: sure

## An outline can merge an ordinary role with an unrelated blend
- where: src/types/outline.ts:51 (OutlineVoice.role)
- scenario: A host cues a blend, reads its generated role from `describe()`, and uses that string as a role in an ordinary cue. The ordinary cue and both blend members now have the same outline role even though the engine folds the blend under a separate symbol. A tool grouping outline nodes by role displays one group where the engine plays two.
- evidence: read
- severity: low
- fix: src/engine/mix/describe.ts
- size: design
- cause: display label used as a role identifier
- confidence: sure

## Files read

src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 4 findings, files read: 6 -->
