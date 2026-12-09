## A named voice can play past its last subject in either direction
- where: src/engine/subject/named.ts:59 (Named constructor)
- scenario: Cue a 100 ms one-pass patch naming two subjects with stagger answers of -30 and -20 ms. Their passes finish 70 and 80 ms after cue. Named supplies a latest delay of 0, so Voice.endsAt schedules coast and completion at 100 ms instead of the documented latest-subject end of 80 ms. In reverse, delays of +20 and +30 ms produce a soonest delay of 0, so a voice cued at 100 ms with rate -1 runs past the earliest subject's start at voice time 20 ms and completes at 0.
- evidence: read
- severity: medium
- fix: src/engine/subject/named.ts
- size: function
- cause: zero included in both extrema of known stagger answers
- confidence: sure

## A motion patch retains the pending changes of its only collected subject
- where: src/engine/subject/numbers.ts:55 (Numbers.take)
- scenario: Keep a spring patch for reuse and schedule several timed `spring.to(subject, value, at)` calls for one object, then let the object be collected before those changes are read. The lone slot has no finalizer, so `Motions.forget` never clears its pending queue unless the host later numbers another subject on that patch. The retained queue can contain arbitrarily many changes even though the patch has no live subjects.
- evidence: read
- severity: low
- fix: src/engine/subject/numbers.ts
- size: function
- cause: first object slot lacks a collection callback
- confidence: sure

## Files read
src/engine/subject/named.ts
src/engine/subject/numbers.ts
src/engine/subject/renumber.ts
src/engine/subject/subject.ts

<!-- done: 2 findings, files read: 4 -->
