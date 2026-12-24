## The booker cannot select an empty tag carried by an imported composition
- where: apps/playground/src/app/EventsPanel.tsx:212 (EventsPanel)
- scenario: Import one voice with tags `[""]` and another untagged voice, then enter a space in the tag field. `tagIn` resolves that input to the carried empty tag, but `|| undefined` clears the filter, so both voices' items can appear. The resolved tag should restrict booking and draining to the tagged voice.
- evidence: read
- severity: low
- fix:
- size: function
- cause: empty tag conflated with no filter
- confidence: sure

## The booked table leaves its time basis ambiguous when the outside clock jumps
- where: apps/playground/src/app/EventsPanel.tsx:287 (EventsPanel)
- scenario: Enable the booker's own clock at 2× and click jump. The marks list shows host timestamps and the booked list shows `take`'s outside-clock timestamps under the bare label “when”, next to “late by”, which the API measures in host milliseconds. The columns should identify their different clocks so a user can read the scheduled time against the intended clock.
- evidence: read
- severity: low
- fix:
- size: line
- cause: time columns omit their clock basis
- confidence: sure

## Space toggles playback from the event lists' keyboard scroll stop
- where: apps/playground/src/app/EventsPanel.tsx:152 (Table)
- scenario: Play the marks-and-hits preset until the booked table overflows, tab to its scrollable section, and press Space to page down. The section falls outside the exemptions in the playground's global Space handler, which prevents the scroll and toggles playback. Space should scroll the focused list.
- evidence: read
- severity: low
- fix: apps/playground/src/app/usePlayback.ts
- size: function
- cause: scroll region missing from playback shortcut exclusions
- confidence: sure

## Project back offers times that have fallen out of history
- where: apps/playground/src/app/ReadBack.tsx:40 (ReadBack)
- scenario: Let the debug panel drive the mix beyond the score length plus its history slack. The playground follows that clock without looping, and blits' history horizon advances above zero. Move the project-back slider to its maximum. It still requests time zero and displays a projection error, although the slider should stop at the oldest readable mix time.
- evidence: read
- severity: low
- fix:
- size: function
- cause: slider range uses clock origin instead of retained history horizon
- confidence: sure

## A slow file read can replace a preset opened after the file was selected
- where: apps/playground/src/app/FileButtons.tsx:28 (FileButtons.open)
- scenario: Select a file that takes time to read, then open a preset while the read is pending. When the read finishes, the file request still matches the component's counter and opens the file over the newer preset. A later composition opening should supersede a pending file read.
- evidence: read
- severity: low
- fix: apps/playground/src/app/VoiceColumn.tsx, apps/playground/src/app/App.tsx
- size: function
- cause: request generation only tracks file selections
- confidence: sure

## Files read

apps/playground/src/app/Events.module.css
apps/playground/src/app/EventsPanel.tsx
apps/playground/src/app/FileButtons.tsx
apps/playground/src/app/ReadBack.tsx
apps/playground/src/app/RulesPanel.tsx
apps/playground/src/app/VoiceColumn.tsx
apps/playground/src/app/ms.ts

<!-- done: 5 findings, files read: 7 -->
