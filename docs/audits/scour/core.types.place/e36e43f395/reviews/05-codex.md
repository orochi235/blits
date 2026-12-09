## The documented show handle cannot release an arc cue without a cast or a second check
- where: src/types/show.ts:180 (ShowHandle.cues)
- scenario: Play the open-hold title arc from docs/show.md and call `handle.cues[2][0].release()`. The element is typed as a general Handle because the return type loses the input cue's kind, although that position is known to contain an ArcHandle and the docs identify it as such.
- evidence: read
- severity: medium
- fix: src/show.ts, docs/show.md
- size: design
- cause: return type loses correspondence to input cues
- confidence: sure

## A kind cue's documented playback limit does not apply when it freezes after
- where: src/types/show.ts:68 (KindCue.length)
- scenario: Give a kind cue length 100 and freeze 'after', with a factory returning a 500 ms patch. The field promises a limit on playback but playKind passes 100 to the factory and installs no end, so the patch plays for its full 500 ms before freezing. The length is only a factory argument in this mode.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: length documentation omits the freeze exception
- confidence: sure

## The show handle exposes fade options that its owner rejects
- where: src/types/show.ts:175 (ShowHandle)
- scenario: Call `play(mix, show, kinds).fade({ at: 'rest' })` to stop a playing show. It typechecks through Handle.fade, but play returns the owner and fadeVoice throws on an owner fading at rest. OwnerHandle already declares the narrower fade signature.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: show handle extends the general voice handle
- confidence: sure

## A composed anchor can silently discard one of its timing instructions
- where: src/types/place.ts:49 (Anchor)
- scenario: Start with `{ with: 'intro' }` and spread it into `{ ...startAnchor, after: 'intro' }` to place the next cue after the intro. The object is assignable to Anchor, but resolve checks after before with and silently ignores with. Composing in the opposite direction produces the same timing regardless of which instruction the caller just added. The two selectors need mutually exclusive fields.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: anchor union accepts objects matching several variants
- confidence: sure

## Placement accepts both alternatives for either edge that cueing refuses
- where: src/types/place.ts:70 (Placement)
- scenario: Give a voice `anchor: { start: 100, in: { with: 'intro' } }` to specify when it starts and is fully in. It typechecks, but checkPlacement throws before starting it. The same happens with a scheduled out and end. The type can express the one-choice rule independently for each edge.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: mutually exclusive placement fields are independently optional
- confidence: sure

## Booking lets a callback assume an event type the mix never checked
- where: src/types/place.ts:168 (BookOptions.take)
- scenario: Cue a hit with a string payload, then register `mix.book<{ note: string }>(opts)` on the same mix. A callback that narrows with `'event' in item` and reads `item.event.note.toLowerCase()` typechecks, but receives the string and throws. The callback's event type is independent of the payloads queued on the mix, and the booker forwards them unchanged.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/engine/mix/mixer.ts
- size: design
- cause: caller-selected event type is unconnected to queued hits
- confidence: sure

## ArcSpec accepts an owner preset whose freeze option makes arc throw
- where: src/types/arc.ts:47 (ArcSpec)
- scenario: Reuse an OwnerSpec preset with `freeze: 'after'` and spread it into an arc with an active part. The spread typechecks because ArcSpec omits freeze without forbidding it, but cueArc throws when it sees the preset's freeze. The existing `remap?: never` guard already prevents the parallel inherited-option mistake.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: omit hides freeze without excluding it structurally
- confidence: sure

## The calls lane reason describes a narrower set of voices than qualification uses
- where: src/types/outline.ts:107 (OffLane)
- scenario: Describe a lone fn voice writing a numeric array channel such as quat. The calls predicate accepts array rests with a numeric op other than last and can report 'calls', although the public reason says the voice writes only vecs. Also, two wide fn voices on the same vec channel can qualify together even though only voices of their own kind write it. A tool using the documented reason cannot explain those results.
- evidence: read
- severity: low
- fix:
- size: line
- cause: description omits array-channel and wide-voice rules
- confidence: sure

## KindCue permits combinations of end, length, and freeze that play rejects
- where: src/types/show.ts:56 (KindCue)
- scenario: A host can type a cue as KindCue with `{ kind: 'slide', length: 300, end: 500 }` or `{ kind: 'slide', freeze: 'after', end: 500 }`. Both fail show validation before playback. The timing alternatives can express which lengths, ends, and freeze modes may be supplied together.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: incompatible timing fields are independently optional
- confidence: sure

## ArcCue permits a cue that contains no playable part
- where: src/types/show.ts:104 (ArcCue)
- scenario: Supply a named cue with only `{ name: 'title', hold: 'open' }` or with `active: []` as its only part. Both typecheck in a Show, but play rejects the whole show because this cue has no piece. The arc cue type can require at least one nonempty part.
- evidence: read
- severity: low
- fix:
- size: design
- cause: optional parts accept an empty arc cue
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts

<!-- done: 10 findings, files read: 4 -->
