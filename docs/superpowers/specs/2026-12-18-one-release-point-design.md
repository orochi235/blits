# One place to let go of a voice

2026-12-18, from the scour entry "Lookup tables with no single release point". The defects it cites were all
fixed one at a time. Each was a table added without being told when what it holds is let go of.

## What was wrong

A voice leaves a mix for good in one of two ways: as it leaves the list of a mix with no history, or once history
no longer reaches it. Each way had its own hand-written list of tables to take it off, and the lists differed. Some
tables were on neither, and kept a voice until a sweep tuned by size ran. An idle or small mix never ran it.

A garbage-collection probe over 23 kinds of voice found these still holding what the mix had let go of:

- the mark index, whose stale entries held voices
- a crowd's row, which held its voice until the crowd was compacted
- the record of the last two frames pulled, once a cue `from: 'current'` stopped it being written
- the steps a chain is patched by, after a seek back, which held voices of the future it replaced

## What replaces it

- **`voice/gone/release.ts` is the one place a voice is let go of for good.** `releaseLeft` and `releaseGone` are its
  two entries, and share one list of steps.
- **A table swept late holds a `Ref`** (`voice/ref.ts`), not the voice. The release empties it, so what waits for the
  sweep holds nothing. The due queue's heap and the mark index do this. Their sweeps now only bound their own size.
- **A voice let go of can come back.** The tape holds the voices it cued, and at rate 0 history lets go of one that
  ended in the hold while a seek to before the hold still makes its cue again. `regain`, beside the release, gives
  it a new `Ref` as it enters the mix.
- **A seek back clears the steps** with the other tables it rebuilds, and the pull record keeps its subjects weakly
  once nothing more is written to it.

A retire event that each table registers with was the entry's proposal. It is not built: registering is as easy to
forget as a line in a list, and a closure a table costs time on the path a voice leaves by. What was missing was
something that fails when a table is forgotten, and the tests below do.

## What was left as it is

- Nearly every module-level table is a `WeakMap` or `WeakSet` keyed by the object it describes. That is already
  right. The rest are constant, or bounded by a size or a call.
- A subject is let go of in `voice/drop.ts` and a mix in `takeOff`, one place each.
- `rememberKey`'s sweep holds keys and `WeakRef`s, so it bounds its own size and holds no subject.
- A tape kept beside a history store is never pruned, and its calls hold what they were made with. A mix dropped
  under a store is kept for a seek to put back. Both are history retention, left to the structural rewind spec.

## What refuses its return

- `test/released.test.ts` plays each kind of voice under each kind of history, lets it go, collects garbage, and
  fails with the path to whatever still holds a voice, a subject, or a dropped mix.
- `test/owners.test.ts` lists every field of the engine that holds one strongly, by what takes it off, and every
  module-level table that is not weak, by what bounds it. A new table fails until it is listed. It also refuses a
  release step called outside `release.ts`.
