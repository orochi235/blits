## Fade stamps the call before its marked frame
- where: site/src/explainers/blending/Fade.tsx:54 (fadeScene)
- scenario: Set the fade time to 2600 ms and scrub to the fade marker. Player dispatches this event before syncing the 2600 ms frame, so the handle stamps its default fade time on the previous frame. The envelope has already begun falling at the marker where the call is supposed to occur.
- evidence: read
- severity: low
- fix: same file
- size: line
- cause: pre-sync dispatch for a current-time fade
- confidence: sure

## Handover's fade and deadline occur before their chart markers
- where: site/src/explainers/blending/Handover.tsx:60 (handoverScene)
- scenario: Select At rest with the default 2500 ms deadline. The fade at the 1900 ms frame is issued before that frame syncs and is stamped at the preceding mix time. The restless dot can therefore disappear a frame before the plotted 4400 ms deadline. Over 400 ms likewise starts its envelope before the displayed fade time.
- evidence: read
- severity: low
- fix: same file
- size: line
- cause: pre-sync dispatch for a current-time fade
- confidence: sure

## Blend's indicator and solid pose disagree after the explainer settles
- where: site/src/explainers/blending/Blend.tsx:109 (Blend draw)
- scenario: Select Held at 0 and switch to another window while playback is running. The explainer settles the solid row's lift to zero while this draw path continues to show by 0 and the unscaled Flat reference at lift 0.3. The selected reference and solid output no longer match even though the display still describes the solid row as the result at that blend setting.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: blend readout and references ignore frame settle weight
- confidence: sure

## Retarget's chart labels overlap on a narrow screen
- where: site/src/explainers/blending/Retarget.tsx:124 (Retarget draw)
- scenario: Use a 280 CSS pixel viewport with the default 16 px root font and move Cut over at to 0 ms. The canvas is 248 px wide and 114 px tall. The fixed top ruler leaves a 22 px chart, so second voice is drawn at y=94 and Position at y=96, both near the left edge. The labels overlap and become unreadable.
- evidence: read
- severity: low
- fix: same file
- size: line
- cause: fixed ruler space without a minimum stage height
- confidence: sure

## The timeline cursor strikes through event captions
- where: site/src/explainers/blending/shared.ts:63 (timeline)
- scenario: In Fade, scrub just past the fade marker until the cursor reaches the middle of the fade() caption. The cursor extends through the caption's vertical band and is painted after the text, putting a full-height ink stroke through its letters. Caption placement only accounts for collisions with other captions.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: cursor overlays the annotation area
- confidence: sure

## Files read
site/src/explainers/blending/Blend.tsx
site/src/explainers/blending/Fade.tsx
site/src/explainers/blending/Handover.tsx
site/src/explainers/blending/Retarget.tsx
site/src/explainers/blending/index.ts
site/src/explainers/blending/shared.ts
<!-- done: 5 findings, files read: 6 -->
