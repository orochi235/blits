## Reverse playback shifts past clock queries onto the wrong host timeline
- where: src/engine/time/transport/transport.ts:1260 (time, when)
- scenario: On a taped transport with ample history and an attached mix, sync at host 0 and 100, set rate to -1, and sync at 150. The drive seeks to mix time 50 and reanchors the live pace with offset 100. Now time(25) reads pace position -75, and when(25) reports host 125. The retained forward run read mix time 25 at host 25. A past timestamp within the reverse run also goes through the offset of the latest landing instead of the drive's run.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: historical queries use the current seek offset during a drive
- confidence: sure

## A seek from one drop cancellation can strand the remaining bookers' bookings
- where: src/engine/time/transport/transport.ts:750 (unbook)
- scenario: Give one mix two bookers on a history transport with seek: 'jump'. Both book an upcoming mark on a sync. Drop the mix, and let the first booking's cancel callback seek the transport forward while the mix stays dropped. The seek increments the generation and skips the already dropped mix. The outer unbook loop then exits before visiting the second booker, leaving its outside booking scheduled after teardown.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek generation invalidates drop cleanup even when the mix stays off
- confidence: sure

## Shrinking in-memory history leaves old announced marks visible
- where: src/engine/time/transport/transport.ts:1207 (historyMs setter)
- scenario: On a transport with history.ms 1000 and no store or mixes, sync at 0, announce a named-score mark there, and sync at 500. Set historyMs to 100. marks(0, 0) still lists the announcement even though reducing the length is documented to discard old history immediately. The announcement stays visible until another sync prunes it, and increasing the length again before that sync can keep it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the shortening path skips announcement expiry
- confidence: sure

## A paging error after a drive lands counts the same playback twice
- where: src/engine/time/transport/transport.ts:682 (cutShort)
- scenario: Use the throwing voice-page store from the forward-seek recovery test in test/engine/history/paging-recovery.test.ts, and advance through the paging boundary with a forward-running drive over a recorded future. When the deferred page fails, the seek still commits its new mix time. driven has already added the elapsed mix time to each member's played before delivering the deferred error. The sync catch then sees a committed landing and cutShort adds that interval again. Drivers using the difference in played owe twice the elapsed output for that sync.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: committed error recovery counts movement already counted by the drive
- confidence: sure

## Files read

src/engine/time/transport/transport.ts
<!-- done: 4 findings, files read: 1 -->
