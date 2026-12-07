## Switching a reverse-playing owner to a span silences the group and its children
- where: apps/playground/src/app/GroupPanel.tsx:151 (written)
- scenario: Set an owner with a child to rate -1, then choose span → the kind change keeps -1, which cueGroups rejects for spans, and the child then has no usable owner. The kind control should prevent the invalid transition or give the span a valid forward rate.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: kind switch preserves an incompatible signed rate
- confidence: sure

## An out-of-pass mark can stop a voice from compiling
- where: apps/playground/src/app/MarksFields.tsx:90 (marksOf)
- scenario: Add a mark at 900 ms to a voice with a 500 ms keyframe pass and click Done → the editor accepts it without a mark warning, then blits' checkMarks throws while cueing the voice. The dialog should surface the invalid time before committing it.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: function
- cause: mark validation checks names only
- confidence: sure

## The mark dialog promises first-pass marks that playback may never reach
- where: apps/playground/src/app/MarksFields.tsx:195 (marksNodes)
- scenario: Set a 500 ms voice to play twice, seek to 300 ms, and add a mark at 100 ms → blits lists it in the second pass. At a negative rate blits does not list it at all. The dialog says the mark is reached on the first pass.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: mark help omits seek and reverse playback
- confidence: sure

## Turning on repeat is offered for children that a span cannot play indefinitely
- where: apps/playground/src/app/VoicePanel.tsx:64 (SCHEMA)
- scenario: Put a finite keyframe voice under a span and enable repeat → the write sets loop to true and spanRefusals drops the child from playback. The panel should prevent selecting indefinite repeat while the span owns the voice, while still allowing a loaded invalid setting to be repaired.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: repeat control ignores the span's finite-child constraint
- confidence: sure

## Nested draft scopes can commit an undo step before the outer draft finishes
- where: apps/playground/src/app/edits.ts:49 (drafting)
- scenario: Call drafting, make a set inside a nested drafting callback, then call set again before the outer callback returns → the inner finally clears routed and the outer set commits immediately. Both calls should stay drafts until the caller settles them.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: nested scopes clear a shared boolean
- confidence: sure

## The score's mix is unnamed
- where: apps/playground/src/app/useScore.ts:17 (useScore)
- scenario: Open the playground with ?panel → useScore creates a mix without a name and immediately unlists it, while the repository requires every demo mix to be named so it can be inspected. The score compile should supply a name and honor that inspection requirement.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: the score compile omits the mix name and opts out of listing
- confidence: sure

## A hit beyond the end of a pass can stop a voice from compiling
- where: apps/playground/src/app/MarksFields.tsx:183 (marksNodes)
- scenario: Add a hit at 500 ms to a voice whose pass is 500 ms and click Done → the dialog commits the hit, but checkHits rejects it because the pass excludes its endpoint. The dialog should explain the allowed range before committing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hit commits omit the pass duration check
- confidence: sure

## The panel lets non-keyframe voices request a keyframe-only start mode
- where: apps/playground/src/app/VoicePanel.tsx:101 (SCHEMA)
- scenario: Select a wave voice and check from current → cueing throws because that mode requires a keys patch, and the voice disappears from playback. The panel should offer the mode only for keys while allowing an invalid saved setting to be cleared.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: from-current control ignores patch kind
- confidence: sure

## The score retains fold IDs after their groups disappear
- where: apps/playground/src/app/useScore.ts:22 (useScore)
- scenario: Repeatedly add a group with a child, fold it, and delete it → each deleted group's ID stays in the Set because only explicitly unfolding an ID removes it. The set can grow past the composition's group limit, and a subsequently opened composition that uses one of those IDs inherits the stale fold.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fold state accumulates IDs independently of group lifetime
- confidence: sure

## Sharing from the debug view drops the flag that opens the debug panel
- where: apps/playground/src/app/useComposition.ts:56 (useComposition)
- scenario: Copy a composition link while the page is open with ?panel and open that link in another tab → the composition opens but the debug panel is absent because the URL builder discards the query and main.tsx checks it to mount the panel. The shared URL should retain the page's debug flag.
- evidence: read
- severity: low
- fix:
- size: line
- cause: share URL omits the current query string
- confidence: sure

## Adding a mark can immediately create a duplicate that the dialog discards
- where: apps/playground/src/app/MarksFields.tsx:100 (MarksDialog)
- scenario: Rename the only mark in the draft to ` mark2 ` and click Add mark → the proposed name is `mark2`, which the next row immediately flags as taken and drops on Done. Name generation should use the same trimmed comparison as validation.
- evidence: read
- severity: low
- fix:
- size: line
- cause: generated names use raw names while validation trims them
- confidence: sure

## The anchor menu offers start placements that disable a voice under a span
- where: apps/playground/src/app/VoicePanel.tsx:128 (SCHEMA)
- scenario: Select a finite voice under a span and use the anchor menu to choose “start with it” → the menu commits a start anchor and spanRefusals removes the voice. The menu should offer only applicable placements under a span, preserving valid end and out anchors.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx
- size: function
- cause: anchor renderer offers the same placements for every owner
- confidence: sure

## Files read

apps/playground/src/app/GroupPanel.tsx
apps/playground/src/app/HintsFields.tsx
apps/playground/src/app/MarksFields.tsx
apps/playground/src/app/OwnerField.tsx
apps/playground/src/app/VoicePanel.tsx
apps/playground/src/app/edits.ts
apps/playground/src/app/useComposition.ts
apps/playground/src/app/useScore.ts

<!-- done: 12 findings, files read: 8 -->
