## A failed history key lookup silently succeeds on the next probe of a rejected subject
- where: src/engine/voice/records/held.ts:109 (held)
- scenario: In an object-subject mix with a history store, cue a voice whose target rejects the object. If `keyOf` throws on the first lookup, the first probe throws after inserting the rejected record. The next probe of that same object returns the cached rejection without retrying the key lookup, even if the callback now succeeds. The sighting stays outside the voice's paging key inventory. Resolve the key before publishing the rejection, as on the reached path.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cached rejection committed before key lookup
- confidence: sure

## Paged motion meeting removals can resurrect collected objects as string subjects
- where: src/engine/voice/records/held.ts:190 (trimMeetings)
- scenario: With a history store and object subjects keyed by ID, probe a delayed motion subject and later drop it, then advance far enough to page its meeting removal. Once the object and its weak key mapping are collected, prepare and seek to a stored frame before removal. The `met` row carries only the ID and is restored as a string in the motion voice's `met` set. Later `landed` calls skip that entry without deleting it. Repeat with many distinct dropped IDs and old seeks can repopulate the set with collected subjects' IDs. Preserve object provenance in the row and skip collected subjects during restore.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage-voice.ts
- size: function
- cause: paged meeting row loses object-subject provenance
- confidence: sure

## A live voice retains expired early records after the last new subject arrives
- where: src/engine/voice/records/held.ts:347 (waits)
- scenario: With lanes disabled, probe a large batch of temporary objects on a long-lived stateful voice while their stagger delays are still ahead. Let the objects go and keep syncing beyond all those delays. With no further new early records, clock edits, or motion rest queries, the early set keeps every record and its patch state strongly reachable for the life of the voice, even though the weak subject store could release them. Prune expired entries as the voice advances.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: early-record pruning depends on insertion or a separate clock or rest operation
- confidence: sure

## Merely meeting delayed motion subjects prevents them from being collected
- where: src/engine/voice/records/held.ts:344 (waits)
- scenario: With lanes disabled, probe transient objects once each while they are still waiting on a motion voice's stagger, let the caller's references go, and keep the motion voice alive. Even an object that never reached its first motion sample stays strongly reachable through `voice.met`. Expiring early records does not clear that set, and `landed` can legitimately keep an unread entry whose first sample would move. Track object meetings weakly so a dropped caller reference can release the subject while a still-live subject remains visible to rest queries.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/mix/signals/rests.ts, src/engine/history/seek/seek.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: iterable meeting index holds object subjects strongly
- confidence: sure

## Files read

src/engine/voice/records/held.ts
src/engine/voice/records/record.ts

<!-- done: 4 findings, files read: 2 -->
