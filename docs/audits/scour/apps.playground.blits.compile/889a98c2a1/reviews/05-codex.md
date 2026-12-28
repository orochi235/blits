## Changing the event tag erases the running event log
- where: apps/playground/src/blits/events.ts:66 (EventLog.retag)
- scenario: Play the “marks and hits” preset until a patch has sent an event, then select a tag it carries in the Events tab → retag runs the rebuild-only reset in attach and loses that event even though the same mix is still playing and the event matches the new filter. A drained event cannot be recovered by rebooking. The documented log starts over on a mix rebuild.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: subscription replacement resets retained entries
- confidence: sure

## Bidirectional formatting controls take up visible letter cells
- where: apps/playground/src/blits/stage.ts:61 (subjectsOf)
- scenario: Paste mixed Hebrew and English with directional isolates, such as `A\u2067שלום\u2069B`, into the stage text field → the isolate initiator and terminator correctly inform bidi ordering but are also given their own blank cells, shifting visible glyph positions and adding invisible animation subjects. The controls should affect ordering without consuming columns.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: formatting controls are laid out as graphemes
- confidence: sure

## Files read

apps/playground/src/blits/compile.ts
apps/playground/src/blits/events.ts
apps/playground/src/blits/frame.ts
apps/playground/src/blits/outline.ts
apps/playground/src/blits/spec.ts
apps/playground/src/blits/stage.ts

<!-- done: 2 findings, files read: 6 -->
