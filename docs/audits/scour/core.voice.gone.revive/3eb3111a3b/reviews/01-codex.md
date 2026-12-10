## Two staged revivals using the same idle motion patch overwrite each other's runs
- where: src/engine/voice/gone/revive.ts:353 (reviveVoice), src/engine/voice/gone/revive.ts:461 (install)
- scenario: Play and finish two described spring voices in sequence, with the same spring options and with subject a first sampled at 1 in the first voice and at 7 in the second. For example, use a per-subject from callback that reads a setting changed between the cues. Have the reviver return a cached idle spring with those options. Prepare a seek into the first lifetime using a store that returns all its records. Both revivals are staged before either installs, both see the same null owner, and both use the same motion. The second install replaces the first voice's base stretch for a with the second voice's base stretch. Rewinding by frame cannot remove a base stretch with no authored change, so the first voice reads from 7 instead of 1.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage-voice.ts
- size: function
- cause: staged revivals do not reserve or isolate their motion state
- confidence: sure

## Reviving a named voice replaces its cue-time stagger answers
- where: src/engine/voice/gone/revive.ts:361 (reviveVoice), src/engine/voice/gone/revive.ts:333 (packVoice)
- scenario: Cue a described voice naming a subject with a stagger callback that reads a host delay of 100 ms. Fade the voice before that delay elapses without probing that subject, and let the voice page out. Change the host delay to 0, seek to 50 ms into the cue, and probe the named subject. Voice construction calls stagger again, and delayOf reads the new Named table even though latest and soonest came from the page. The subject contributes immediately. An in-memory seek uses the original cue-time answer and the subject is still waiting.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/subject/named.ts
- size: function
- cause: packed voices omit the named stagger table
- confidence: sure

## Paging forgets a target predicate's cached rejection
- where: src/engine/voice/gone/revive.ts:245 (packVoice)
- scenario: With lanes disabled, cue a described voice whose target checks a subject's enabled flag. Probe a disabled subject while the voice plays, so it caches false. Let the voice finish and page out, then enable the subject and seek to a frame after that probe and before the voice finished. The page contains only reaching records and the rejected subject never got a key in the rejection path. The next probe reruns target and the voice contributes, although the same seek with the voice still in memory restores the cached rejection.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: voice pages keep only positive target answers
- confidence: sure

## Files read

src/engine/voice/gone/revive.ts

<!-- done: 3 findings, files read: 1 -->
