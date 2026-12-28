## A retained snapshot seed blocks restoration of newer snapshots from a pause
- where: src/engine/history/unpage-voice.ts:138 (unpageVoice)
- scenario: Use a stored mix with history.every set to 0 and take stateful snapshots during a pause using the handle-seek and probe pattern in test/engine/history/tape/project.test.ts. Stop probing while syncs age out those numbered frames, then probe once after several newer frames at the same mix time have been retained. The probe keeps a snapshot seed and pages snapshots between that seed and the first retained pause frame. Resume and advance without probing until the first retained pause frame itself pages out. Prepare that numbered frame and seek to it. Its latest snapshot is among the archived snapshots, but before() discards it because it is newer than the retained seed. The seek uses the older seed instead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshot restore assumes paging only removes a prefix
- confidence: likely

## A later archive restore can resurrect an announcement cut from the drop frame
- where: src/engine/history/unpage.ts:165 (cut)
- scenario: On a stored transport with a tape and two named mixes, drop one mix and announce a mark on the transport in the same frame. Advance far enough to page the frame and mark, prepare that frame, and seek back to it. The rewind lands before the drop and removes the later announcement from memory using stays(). Make a new host call there to abandon the old future. Then prepare and read older history again. The archived mark survived because store.cut() keeps every row in the target frame, and unpageTransport() accepts it by order. The abandoned announcement should stay absent.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/marks/listed.ts
- size: design
- cause: archive cutoff ignores announcement order within the retained frame
- confidence: sure

## An expired pause frame keeps asking for preparation after a successful store load
- where: src/engine/history/unpage.ts:131 (preparedFrame)
- scenario: Save a numbered frame from a long rate-0 pause on a mix with a history store. Keep syncing until Frames.push trims that frame from the middle of its list, then resume and advance until the oldest retained frame also has a newer number. Await prepare({ frame }) against the repository's memory store and try to project or seek to that number. The load completed and has no matching frame because the pause trim never paged it. preparedFrame() still throws HistoryMiss instructing the caller to repeat the same preparation. Once a covering load has established that the number is absent, report it as unavailable.
- evidence: read
- severity: low
- fix:
- size: function
- cause: missing archived frame and missing preparation share one error path
- confidence: sure

## Files read
src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts
<!-- done: 3 findings, files read: 4 -->
