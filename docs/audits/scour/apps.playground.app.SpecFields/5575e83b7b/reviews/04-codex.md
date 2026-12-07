## Anchor inserts can name a voice outside the anchor's lookup scope
- where: apps/playground/src/app/AnchorRow.tsx:20 (AnchorRow)
- scenario: A voice inside a group has a sibling named "lead", but the first voice on its score is a top-level voice named "intro". The row says “it” is intro and inserts {"start":{"after":"intro"}}, although a plain name resolves among siblings and the inserted anchor cannot find that voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groups.ts
- size: function
- cause: candidate selection omits owner scope
- confidence: sure

## Anchor presets that need no other voice are disabled in a one-voice score
- where: apps/playground/src/app/AnchorRow.tsx:44 (AnchorRow)
- scenario: In a composition with one voice, the insert menu blocks “start at 1 s, be gone by 3 s”, despite that preset using only absolute times and requiring no second voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: one prerequisite applied to every preset
- confidence: sure

## Anchor placeholder can show invalid JSON for a valid voice name
- where: apps/playground/src/app/AnchorRow.tsx:34 (AnchorRow)
- scenario: Name a sibling The "intro". The placeholder interpolates those quotes directly into the JSON string and shows an example that fails the row's JSON parser. It should show a JSON-escaped name.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unescaped JSON interpolation
- confidence: sure

## Reinserting the current anchor can leave rejected text visible without its error
- where: apps/playground/src/app/AnchorRow.tsx:21 (AnchorRow)
- scenario: Insert “start with it”, replace its text with malformed JSON, and commit. Choose “start with it” again. The row clears the error but gives ExprInput the same serialized value as before, so the widget's draft reset never runs and it still shows the malformed JSON.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ExprInput/ExprInput.tsx, apps/playground/src/widgets/draft.ts
- size: function
- cause: preset replacement relies on a value change
- confidence: sure

## Anchor menu offers start placements that stop span children from playing
- where: apps/playground/src/app/AnchorRow.tsx:39 (AnchorRow)
- scenario: Select a voice held by a span and use “start with it” or “be fully in 100 ms after it is”. The menu writes a start-side placement, then span validation rejects the voice and it disappears from playback. The menu should offer only placements the child can use.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: insertion options ignore span restrictions
- confidence: sure

## Clearing blend code displays a blank field while playback keeps using the old expression
- where: apps/playground/src/app/BlendField.tsx:46 (BlendRow)
- scenario: Select all of a blend's expression, delete it, and press Enter. The commit drops the blank value without an error or a reset. The field stays blank while playback uses the previous expression.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ExprInput/ExprInput.tsx
- size: function
- cause: silent rejection leaves draft visible
- confidence: sure

## Blend stop readout counts voices that playback excluded
- where: apps/playground/src/app/BlendField.tsx:38 (BlendRow)
- scenario: Blend three voices, then give the first voice a target expression with a syntax error. Playback cues the remaining two voices and gives the middle voice stop 1 of 2, full at 0. The row still reports stop 2 of 3, full at 0.50.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: design
- cause: readout uses configured membership instead of cued membership
- confidence: sure

## Follow-a-level preset silently makes the voice weight zero when the composition has no mouse level
- where: apps/playground/src/app/WeightField.tsx:9 (PRESETS)
- scenario: In a composition with no levels or with a level named "mix", choose “follow a level”. The inserted expression looks up "mouse", resolves to a constant zero, and leaves the voice with no contribution and no diagnostic. The insertion should use an available level or tell the user a level is needed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preset assumes a composition-specific level
- confidence: sure

## An unrelated key release splits one held stepper edit into two undo steps
- where: apps/playground/src/app/drafting.ts:21 (settleOnEnd)
- scenario: Hold the mouse on a numeric increment stepper while it repeats. Tap and release Shift with the mouse still down, allow more repeats, and release the mouse. The window keyup commits the first part of the hold, so undo only reverses the increments after Shift was released. The entire hold should undo once.
- evidence: read
- severity: low
- fix:
- size: design
- cause: global end events are not matched to the active gesture
- confidence: sure

## A second playground can lose the undo entry for a numeric edit
- where: apps/playground/src/app/drafting.ts:28 (settleOnEnd)
- scenario: Two playground roots in the same window have separate Drafting providers. Commit a numeric value in each before any end event or timeout, such as through two stepper pointer presses. Only the first provider's settle callback is stored, so the second provider's edit never becomes an undo entry on release.
- evidence: read
- severity: low
- fix:
- size: function
- cause: one pending settlement shared by distinct providers
- confidence: sure

## The fit result exceeds the supported minimum sidebar width
- where: apps/playground/src/app/Group.module.css:125 (.result)
- scenario: Open a running span's fit result and drag the sidebar to its supported 280 px width. The five columns require at least 45ch plus four gaps while the tab and panel padding reduce the available width. The readout overflows the panel horizontally, so some values require sideways scrolling. The columns should wrap or adapt to the available width.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed single-row minimum width
- confidence: likely

## Files read
apps/playground/src/app/AnchorRow.tsx
apps/playground/src/app/BlendField.tsx
apps/playground/src/app/FitSteps.tsx
apps/playground/src/app/Group.module.css
apps/playground/src/app/PanelTabs.module.css
apps/playground/src/app/PanelTabs.tsx
apps/playground/src/app/SpecFields.tsx
apps/playground/src/app/WeightField.tsx
apps/playground/src/app/drafting.ts
<!-- done: 11 findings, files read: 9 -->
