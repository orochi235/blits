## Reviving an older voice can overwrite a later retired voice's motion
- where: src/engine/voice/gone/revive.ts:353 (reviveVoice)
- scenario: Cue a described tween A, retire it, then cue B with the same tween on a separate mix after A is done. Give the same subject a different target in B and retire B as well. Advance A's mix until A pages while B stays in memory on its own clock. If A's reviver returns that tween, preparing and seeking into A installs A's runs into the tween still held by B. The owner is null because B has retired, but its paging ownership is still B's. A later historical read in B's mix reads the overwritten motion.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: revival checks active ownership and ignores retained paging ownership
- confidence: sure

## A revived motion can page out runs that a drop already removed
- where: src/engine/voice/gone/revive.ts:466 (reviveVoice)
- scenario: Retire and page described motion A, then reuse its patch for B. Prepare a seek to after A retired and while B is live, with a reviver that returns the original patch. A is restored as a retired voice on a private copy. Drop a subject with a run in A before A pages again. The drop releases the run from the private copy, but repaging takes the archived snapshot captured at install, which still has that run. Another revival installs the dropped run as current in addition to loading its release history.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: private revived patch is repaged from a stale install-time snapshot
- confidence: sure

## Revival asks named staggers again and uses the new delays
- where: src/engine/voice/gone/revive.ts:361 (reviveVoice)
- scenario: Cue a described finite voice naming a subject while its stagger callback returns 100 ms. Leave that subject unprobed, let the voice finish and page, then change the input the callback reads so it returns 0 ms. Prepare and project 50 ms into the old voice. The revived constructor asks the callback again, and the subject can contribute immediately instead of waiting for its original 100 ms. The same read with the voice retained in memory uses the answer taken at cue.
- evidence: read
- severity: medium
- fix: src/engine/subject/named.ts, src/engine/voice/voice.ts
- size: design
- cause: the packed voice stores the stagger bounds and journal but omits named subjects' cue-time delays
- confidence: sure

## Paging forgets subjects that the voice's target rejected
- where: src/engine/voice/gone/revive.ts:250 (packVoice)
- scenario: Probe a subject while a described voice's target predicate rejects it, then retire and page the voice. Change the setting the predicate reads so it accepts that subject. Prepare and seek to after the rejected probe while the voice was playing. The pager omitted the negative sighting, so the next probe asks the target again and starts contributing. In-memory history keeps the rejection for that subject's life.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: rejected subject records are unkeyed and excluded from the voice snapshot
- confidence: sure

## Files read

src/engine/voice/gone/revive.ts

<!-- done: 4 findings, files read: 1 -->
