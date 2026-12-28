## A deferred rate change skips the next sleeping mix when a wake listener drops its own mix
- where: src/engine/time/transport/transport.ts:1142 (setRamp)
- scenario: Sync a shared transport with two idle mixes and read its inert property to put both to sleep. Have the first mix's onWake listener drop itself, then set the transport rate to 2. The first stir invokes the listener synchronously and splices the live members array, so iteration skips the second mix and its onWake listener never hears the change. The second mix should wake as it does for a rate change on an awake transport.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: live array iteration across wake callbacks
- confidence: sure

## A failed rebased sync leaves the previous frame using the new host offset
- where: src/engine/time/transport/transport.ts:526 (cutShort)
- scenario: Sync a transport with an active mix at host time 100, call rebase, then sync at 1000 with a documented read callback such as reduce throwing during a waiting move. The failure restores the transport's timestamp and internal host position to 100 but leaves the offset at 900. A past clock query such as time(90) now returns -810 on the previously unpaced clock instead of 90. The restored frame should retain its prior timestamp mapping.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: incomplete clock rollback
- confidence: likely

## Announcing a score mark leaves a sleeping transport's booker asleep
- where: src/engine/time/transport/transport.ts:370 (announce)
- scenario: Attach a booker to a mix and let its shared transport go inert with no pending work. Announce a named score mark at a future host timestamp on the transport. The booker now has pending work, but announce only adds the mark and records it. No wake reaches a frame loop waiting on onWake, so the mark is never booked unless unrelated work restarts syncing.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: function
- cause: announcement does not notify the frame loop
- confidence: sure

## A rate set before startup runs from the timestamp of a failed first sync
- where: src/engine/time/transport/transport.ts:668 (syncAt)
- scenario: Set a new transport's rate to 2 before its first sync. Give its mix a reduce callback that throws once, then sync at 100 and retry at 200. The failed sync anchors the waiting pace at 100 before reduce throws and leaves that anchor in place even though now and timestamp roll back to their unsynced values. The first successful sync then starts at mix time 300. A rate set before startup should anchor at 200, giving mix time 200 on that first successful frame.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: first pace anchor survives a failed move
- confidence: sure

## A seek made by a reverse-playback listener is counted as played time
- where: src/engine/time/transport/transport.ts:501 (syncChecked)
- scenario: With a tape and a member mix, sync to 200, seek back to 100, set rate to -1, and register an onSeek listener that unsubscribes itself and seeks to 180. The next sync runs the clock backward to 90 and calls the listener, which leaves it at 180. syncChecked compares 180 with 100 and adds 80 to the mix's played counter. The backward sync and the listener's explicit seek should both add zero.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: playback measured after a listener moves the clock
- confidence: sure

## A paused transport with no mixes sleeps while a recorded call still needs a frame
- where: src/engine/time/transport/transport.ts:392 (inert)
- scenario: Use a taped transport with no mixes, set rate to zero, and sync twice at distinct timestamps. Save the first paused frame number and announce a named mark in the second frame. Seek to the first frame, then sync once at the unchanged host timestamp. The announcement remains ahead at the same mix time and needs host time to reach its recorded frame. The sync clears woken, and inert returns true despite replaysAt giving a finite deadline, so a ticker sleeps instead of replaying the announcement.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: empty-transport inert check ignores replay deadlines
- confidence: likely

## A read callback can add a mix to the transport being read
- where: src/engine/time/transport/transport.ts:275 (join)
- scenario: In a shared mix's reduce callback during sync, construct another mix with that same transport and retain it. join inserts the new member while the original transport is mid-read. The callback can immediately observe the membership change through has, and the new mix misses the move pass whose membership was already captured. Like dropping a member or changing the shared clock, joining should be refused before it changes the transport during a read.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: missing read guard at membership insertion
- confidence: sure

## Files read

src/engine/time/transport/transport.ts

<!-- done: 7 findings, files read: 1 -->
