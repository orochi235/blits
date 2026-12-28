## A patch callback can drain and consume the mix's event queue
- where: src/engine/mix/mixer.ts:1140 (drain)
- scenario: A step patch sends an event and then calls its mix's public drain while probing. The call returns and consumes the queued events, including any earlier events the host has yet to drain. If the step then throws, its event has already escaped the rollback in runStep. A callback running inside a read should be refused before it consumes events.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing read guard on a destructive read
- confidence: sure

## Mute can fade some voices and leave the change off the tape when reduce throws
- where: src/engine/mix/mixer.ts:1114 (muteAs)
- scenario: Cue two live voices on a mix with a history tape and a host reduce callback. Call mute({ over: 100 }) when reduce returns false for the first fade and throws for the second. The first voice is already fading, the second is untouched, and record is never reached. Playing the tape back through that moment cannot reproduce the fade that happened live. A single mute should resolve reduce before mutating either voice and use that answer for the whole call.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reduced motion is read during the mutation loop
- confidence: sure

## An exact-time projection of a dropped mix can show a pose different from its stopped pose
- where: src/engine/mix/mixer.ts:982 (project)
- scenario: On a transport with history, sync and probe a live constant voice, then mute it with over: 0 and drop the mix without syncing again. The mix stood muted at the drop and its direct probe gives rest. project(mix.now) instead requests the numbered frame and uses the historical cut for what had shown before the after-read mute. A numeric projection at the mix's own time should agree with its stopped probe.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the stopped numeric read is converted to a historical frame read
- confidence: sure

## A standalone mix can put its frame loop to sleep while reverse playback is running
- where: src/engine/mix/mixer.ts:1074 (inert)
- scenario: Play a long voice with constant weight on a standalone mix with history and a tape. Pause with rate = 0 and sync, then set rate = -1, rebase, and sync once. The rebase makes this sync hold mix time, and landing that frame clears stirred. The recorded pace is still stopped, so restful sees an already-started voice at steady weight and inert returns true. A ticker using the mix then has no reason to drive the next frame, even though the reverse drive would move the voice on it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the mix's sleep check ignores the active drive
- confidence: sure

## Files read

src/engine/mix/mixer.ts

<!-- done: 4 findings, files read: 1 -->
