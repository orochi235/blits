## Arc piece voices can keep names reserved by show cues
- where: src/types/show.ts:35 (CueBase.name)
- scenario: A show has a cue named `intro` and a later arc whose active kind returns a voice also named `intro`. The ordinary cue path strips factory names that match cue names, but `playArc` forwards the piece voice's name to `mix.arc`. A query naming the show's score can find that later voice across owners and choose it as the last cued `intro`, although the documented name reservation says the cue wins.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: function
- cause: cue-name filtering only runs on the ordinary cue path
- confidence: sure

## A custom RAF's timestamp is ignored when the caller adds the recommended clock
- where: src/types/ticker.ts:43 (TickerOptions.raf)
- scenario: A custom RAF delivers timestamp 100, and a same-origin `now` reads 104 when the callback runs. The RAF docs say the mixes sync by the delivered timestamp and recommend adding `now` for boundary sleeps. With both supplied, the frame syncs at 104, and `after` receives 104 too. The caller cannot rely on the documented frame timestamp once it adds the clock.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: RAF clock precedence is undocumented
- confidence: sure

## A fresh ticker's hold calls after even with no mixes
- where: src/types/ticker.ts:76 (Ticker.hold)
- scenario: Create a ticker, register `after`, and acquire a hold before any mixes are added. The first frame calls the callback despite having no mix to sync and no wake call. The hold contract says frames that show nothing new skip `after`. The second idle frame does skip it.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: ticker starts with a synthetic wake pending
- confidence: sure

## Files read

src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 3 findings, files read: 6 -->
