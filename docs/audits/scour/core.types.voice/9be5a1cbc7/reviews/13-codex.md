## A subject fade is discarded during a running whole-voice fade despite the handle contract
- where: src/types/voice.ts:599 (Handle.fade)
- scenario: Cue a voice for two subjects, start a 100 ms whole-voice fade, advance halfway through it, then call `fade({ subject: first, over: 0 })` and probe both. The first subject still contributes on the whole-voice ramp because `fadeVoice` drops the subject call when the voice is fading. The handle contract says the subject fade can still start, so the first subject should leave immediately and the second should continue on the whole-voice ramp.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: subject dispatch suppresses fades on a fading voice
- confidence: sure

## An owner accepted as a Handle exposes a fade call that always throws
- where: src/types/voice.ts:466 (OwnerHandle)
- scenario: Put the result of `mix.owns()` and a normal cue handle in a typed `Handle<string>[]`, then use the documented `fade({ at: 'rest' })` on the collection. Both handles are assignable to that type, but the owner throws even while live because it only supports timed whole-owner fades. The shared type should expose only operations all its handles support.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/engine/voice/handle.ts
- size: design
- cause: owner subtype narrows inherited method parameters
- confidence: sure

## A nested span cannot set its budget strength independently of its parent fit strength
- where: src/types/voice.ts:422 (SpanSpec.priority)
- scenario: Nest a tightly budgeted span under a parent span and try to keep the nested budget strong while allowing the parent to sacrifice that child when space runs out. Setting `priority: 'strong'` also makes the child strong in the parent, while setting `priority: 'weak'` prevents the nested span from spilling weaker children to enforce its own budget. The two documented strengths need independent options.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: budget strength and child claim strength share one field
- confidence: sure

## The store load contract can omit the control baseline for an earlier frame at the requested time
- where: src/types/history.ts:52 (HistoryStore.load)
- scenario: Set a voice's weight to 0.5 at mix time 50, then pause at 100 and set it to 0.8 on a later paused frame. After the frames and control records page out, a store implementing the documented minimum for `prepare(100)` returns all frames at 100 but omits the weight record at 50 because that control stream has a newer timestamp at 100. Project the earlier numbered frame at 100. Its frame cut excludes the 0.8 write, but its 0.5 baseline was never loaded. The contract needs to require the last record strictly before the requested time as well as the tied and later records.
- evidence: read
- severity: medium
- fix: test/engine/history/paging-frames.test.ts
- size: line
- cause: timestamp predecessor can be newer than a numbered frame cut
- confidence: likely

## The owner remap type accepts a missing window even though every owner needs one
- where: src/types/voice.ts:384 (OwnerSpec.remap)
- scenario: Reuse the valid finite-voice remap `{ length: 500 }` when building an owner. `mix.owns({ remap: { length: 500 } })` typechecks but throws before cueing because there is no source window to infer. The owner option should require its window while retaining the voice's optional window.
- evidence: read
- severity: low
- fix:
- size: design
- cause: owner and voice share a window-optional remap type
- confidence: sure

<!-- A broad documentation search displayed excerpts from prior audit records. The first three findings were recorded before that search. The later findings address a missing earlier control baseline and the owner remap type. -->

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 5 findings, files read: 2 -->
