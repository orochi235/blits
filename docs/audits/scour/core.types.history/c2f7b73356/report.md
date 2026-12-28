# core.types.history: saturation

Repeated blind reviews of the area `core.types.history` (4 files, 857 lines) at the frozen commit
`c2f7b73356`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D62 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.18. `skulkr ledger report core.types.history` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   2 |        8 |   8 |   0 |          – |      – |        – | $0.44 |    $0.06 |     3.1 |
|   2 | codex  |        5 |   0 |        8 |   3 |   5 |        8.4 |    0.5 |     5.3% | $0.39 |    $0.10 |     2.9 |
|   3 | codex  |        7 |   4 |       12 |   7 |   2 |       20.2 |    8.2 |    27.2% | $0.61 |    $0.12 |     4.3 |
|   4 | codex  |        6 |   3 |       15 |  10 |   2 |       33.8 |   18.8 |    33.9% | $0.42 |    $0.12 |     3.4 |
|   5 | codex  |        5 |   2 |       17 |  11 |   3 |       33.1 |   16.1 |    31.2% | $0.45 |    $0.14 |     3.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        34 |       29 |       54.0 |   25.0 |    39.5% |       – |
| all sources | Chao2     |        34 |       29 |        5.0 |   25.0 |    39.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                       | where                                                                        | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A paused empty transport reports an immediate next frame despite its grid                                                    | src/types/transport.ts:69 (Transport.next)                                   |     – |     0 | low      |
| D2  | A mix loses its explicit grid if it joins a transport already using that grid                                                | src/types/transport.ts:63 (Transport.grid)                                   |     – |     0 | medium   |
| D3  | Preparing a resident frame can load the store when a paged frame shares its time                                             | src/types/transport.ts:85 (Transport.prepare)                                |     – |     0 | medium   |
| D4  | An idle ungridded member prevents a transport ticker from sleeping between grid boundaries                                   | src/types/transport.ts:69 (Transport.next)                                   |     – |     0 | medium   |
| D5  | The public type does not state that a mix must be a member of the projection before it is passed to of                       | src/types/transport.ts:39 (TransportProjection.of)                           |     – |     0 | low      |
| D6  | Preparing by time can load from the store even while that time remains in memory                                             | src/types/transport.ts:81 (Transport.prepare)                                |     – |     0 | low      |
| D7  | The Stretch documentation sends callers to an API that returns individual timestamps                                         | src/types/timing.ts:19 (Stretch)                                             |     – |     0 | low      |
| D8  | Timing documents subject-filtered playback bounds as voice-wide                                                              | src/types/timing.ts:71 (Timing.plays)                                        |     – |     0 | medium   |
| D9  | Timing reports passes for other subjects when the requested subjects reach none                                              | src/types/timing.ts:13 (TimingOptions.subjects)                              |     1 |     5 | medium   |
| D10 | Timing.shows docs promise that a fade extends the shown time in wording that also reads as applying to a subject fade        | src/types/timing.ts:79 (Timing.shows)                                        |     1 |     1 | medium   |
| D11 | Timing.rate documentation omits that a completed voice reports its last-played rate                                          | src/types/timing.ts:65 (Timing.rate)                                         |     – |     0 | low      |
| D12 | The documented store load policy loses older frames at a paused mix time                                                     | src/types/history.ts:50 (HistoryStore.load)                                  |     – |     0 | medium   |
| D13 | History revivers cannot return specs with host-typed weight signals                                                          | src/types/history.ts:27 (HistoryOptions.revive)                              |     – |     0 | medium   |
| D14 | The documented store key makes the two transport clock records from one rebase overwrite each other                          | src/types/history.ts:47 (HistoryStore.page)                                  |     – |     0 | medium   |
| D15 | Store load groups records without the mix in the key, so records from different mixes can mix together                       | src/types/history.ts:52 (HistoryStore.load)                                  |     – |     0 | medium   |
| D16 | The history store type accepts asynchronous writes but gives no contract for when they complete                              | src/types/history.ts:50 (HistoryStore.page)                                  |     – |     0 | medium   |
| D17 | A tape branch timestamp can differ from the host time its type promises                                                      | src/types/history.ts:143 (TapeBranch.timestamp)                              |     – |     0 | low      |
| D18 | A store following the documented load contract can discard the snapshot a numbered seek needs                                | src/types/history.ts:60 (HistoryStore.load)                                  |     1 |     4 | medium   |
| D19 | A host touch can carry a voice ID even though the paging contract says it cannot                                             | src/types/history.ts:113 (Paged.voice)                                       |     1 |     1 | medium   |
| D20 | The watched subject list retains old subjects across frames with no reads                                                    | src/types/watch.ts:69 (Watched.subjects)                                     |     – |     0 | medium   |
| D21 | Registry notifications also report mixes explicitly closed by the host                                                       | src/types/watch.ts:26 (RegistryChange)                                       |     – |     0 | low      |
| D22 | Hold.step can throw for a paused mix                                                                                         | src/types/watch.ts:182 (Hold.step)                                           |     – |     0 | medium   |
| D23 | A hold does not defer seek on a mix attached to a shared transport.                                                          | src/types/watch.ts:163 (Hold)                                                |     – |     0 | low      |
| D24 | Watching removes pull's capacity bound for iterable subjects.                                                                | src/types/watch.ts:62 (Watched.watch)                                        |     – |     0 | medium   |
| D25 | Debugger reads can reach behind now without recorded history.                                                                | src/types/watch.ts:81 (Watched.read)                                         |     – |     0 | low      |
| D26 | One debugger subscriber can erase another subscriber's frame data.                                                           | src/types/watch.ts:130 (WatchedFrame.probed)                                 |     – |     0 | medium   |
| D27 | A held debugger frame reports synthetic host time.                                                                           | src/types/watch.ts:128 (WatchedFrame.timestamp)                              |     – |     0 | medium   |
| D28 | Reading a dropped mix through its watcher changes the mix's known subjects                                                   | src/types/watch.ts:86 (Watched.read)                                         |     – |     0 | low      |
| D29 | A watched mix's default read throws if called before the mix's first sync                                                    | src/types/watch.ts:86 (Watched.read)                                         |     – |     0 | low      |
| D30 | A watched pose can be missing methods that its type promises                                                                 | src/types/watch.ts:153 (Probed.pose)                                         |     – |     0 | medium   |
| D31 | The Registry.history docs leave out the default history that transport creation applies                                      | src/types/watch.ts:22 (Registry.history)                                     |     – |     0 | low      |
| D32 | Pulled.columns is typed as always present, but the host can omit it                                                          | src/types/watch.ts:163 (Pulled.columns)                                      |     – |     0 | medium   |
| D33 | When a channel holds an object that cannot be cloned, several watchers share one mutable pose value                          | src/types/watch.ts:152 (Probed.pose)                                         |     – |     0 | low      |
| D34 | Watched pull snapshots include stale, unwritten values left in the tails of reused buffers                                   | src/types/watch.ts:162 (Pulled.columns)                                      |     – |     0 | low      |
| D35 | Cloned maps and sets are typed as keeping their entries' original prototypes, which cloning does not preserve                | src/types/watch.ts:167 (Cloned)                                              |     – |     0 | medium   |
| D36 | Watched.held is typed as always a boolean, but supported older mixes do not have the property                                | src/types/watch.ts:94 (Watched.held)                                         |     – |     0 | low      |
| D37 | The Registry docs leave out the option to opt a mix out of the debugger listing                                              | src/types/watch.ts:8 (Registry)                                              |     – |     0 | low      |
| D38 | Cloned types a watched Node Buffer as keeping its Buffer methods, which cloning does not preserve                            | src/types/watch.ts:169 (Cloned)                                              |     – |     0 | low      |
| D39 | Registry entries accept subjects of the wrong type                                                                           | src/types/watch.ts:15 (Registry.entries)                                     |     – |     0 | medium   |
| D40 | Cloned pose types promise inherited class getters that snapshots omit                                                        | src/types/watch.ts:213 (Cloned)                                              |     – |     0 | medium   |
| D41 | Watched pose types erase callable data that the snapshot actually retains                                                    | src/types/watch.ts:197 (Probed.pose), src/types/watch.ts:213 (Cloned)        |     – |     0 | low      |
| D42 | Cloned types Float16Array snapshots as never                                                                                 | src/types/watch.ts:225 (Cloned)                                              |     – |     0 | low      |
| D43 | The mark range documentation omits marks already passed before a clock reversal                                              | src/types/watch.ts:105 (Watched.marks)                                       |     – |     0 | low      |
| D44 | Watched poses promise structuredClone semantics for enumerable symbol keys, but the snapshots retain those keys              | src/types/watch.ts:194 (Probed.pose)                                         |     – |     0 | medium   |
| D45 | The watched subject list includes subjects of voices that are still pending                                                  | src/types/watch.ts:84 (Watched.subjects)                                     |     – |     0 | low      |
| D46 | Watched kinds can contain a synthesized vector kind                                                                          | src/types/watch.ts:67 (Watched.kinds)                                        |     – |     0 | low      |
| D47 | A retained entry's watch and hold methods omit the closed-mix exception                                                      | src/types/watch.ts:82 (Watched.watch), src/types/watch.ts:117 (Watched.hold) |     – |     0 | low      |
| D48 | Registry-added history loses its provenance across copies of blits                                                           | src/types/watch.ts:144 (WatchedHistory.added)                                |     – |     0 | low      |
| D49 | Hold.setGrid rejects the original typed mix it is meant to configure                                                         | src/types/watch.ts:314 (Hold.setGrid)                                        |     – |     0 | medium   |
| D50 | A watched pose's Cloned type promises symbol-keyed fields that the snapshot drops                                            | src/types/watch.ts:216 (Cloned)                                              |     1 |     2 | medium   |
| D51 | The Hold type promises grid and setGrid controls that older listed mixes lack                                                | src/types/watch.ts:339 (Hold.grid and Hold.setGrid)                          |     – |     0 | medium   |
| D52 | A watched frame has only one sample time even when a grid change splits its reads across times                               | src/types/watch.ts:177 (WatchedFrame.now)                                    |     – |     0 | medium   |
| D53 | An erased registry mix accepts output buffers its probe cannot write                                                         | src/types/watch.ts:47 (Watched.mix and Hold.mixes)                           |     – |     0 | medium   |
| D54 | The watched probe's snapshot guarantee omits the exception for shared memory, which stays shared with the live value         | src/types/watch.ts:200 (Probed.pose)                                         |     1 |     2 | medium   |
| D55 | Cloned treats required nullable callbacks as guaranteed fields                                                               | src/types/watch.ts:268 (Cloned)                                              |     – |     0 | medium   |
| D56 | Watched frames miss reads made through methods bound before watching began                                                   | src/types/watch.ts:79 (Watched.watch)                                        |     – |     0 | medium   |
| D57 | Watched voice bounds omit around balls on unindexed mixes                                                                    | src/types/watch.ts:163 (WatchedVoice.within)                                 |     – |     0 | low      |
| D58 | sampledAt misses grid changes that read replays from tape                                                                    | src/types/watch.ts:59 (Watched.sampledAt)                                    |     – |     0 | medium   |
| D59 | Registry calls a listener after it unsubscribes during dispatch                                                              | src/types/watch.ts:16 (Registry.on)                                          |     – |     0 | medium   |
| D60 | Watch delivery is documented as requiring a new frame, but an unsuccessful sync can also publish it                          | src/types/watch.ts:79 (Watched.watch)                                        |     – |     0 | low      |
| D61 | A transport projection can move the live history boundary                                                                    | src/types/transport.ts:39 (TransportProjection)                              |     1 |     1 | low      |
| D62 | A hold reports it can step by zero before the first sync                                                                     | src/types/watch.ts:344 (Hold.canStep)                                        |     1 |     5 | low      |
| D63 | The timing loop override cannot take the documented single-pass loop setting                                                 | src/types/timing.ts:20 (TimingOptions.loop)                                  |     3 |     1 | low      |
| D64 | A transport projection exposes a mix parked before it joined                                                                 | src/types/transport.ts:52 (TransportProjection.of)                           |     3 |     1 | medium   |
| D65 | Transport.has conflates joins in different frames at one host timestamp                                                      | src/types/transport.ts:161 (Transport.has)                                   |     3 |     1 | low      |
| D66 | A dropped mix reports that a debugger holds its stopped clock                                                                | src/types/watch.ts:131 (Watched.held)                                        |     3 |     1 | low      |
| D67 | A held step can advance several engine frames                                                                                | src/types/watch.ts:337 (Hold.step)                                           |     4 |     1 | low      |
| D68 | Cloned makes SharedArrayBuffer methods optional                                                                              | src/types/watch.ts:268 (Cloned)                                              |     4 |     1 | low      |
| D69 | Transport catch-up documentation omits the history required by frames                                                        | src/types/transport.ts:30 (TransportOptions.catchUp)                         |     4 |     2 | medium   |
| D70 | Cloned types a watched Date subclass as keeping its subclass methods, which the snapshot loses                               | src/types/watch.ts:268 (Cloned)                                              |     5 |     1 | medium   |
| D71 | A history store set through the registry is shared by mixes on independent clocks, so their record keys collide              | src/types/watch.ts:18 (Registry.history)                                     |     5 |     1 | medium   |
| D72 | Trace rejects long windows on a coarse mix grid before checking that grid                                                    | src/types/trace.ts:11 (TraceOptions.grid)                                    |     – |     0 | medium   |
| D73 | An exact gridded trace returns the old value at a right endpoint that falls on a grid boundary                               | src/types/trace.ts:43 (Run)                                                  |     – |     0 | medium   |
| D74 | A trace spanning a switch to or from a grid treats ungridded time as constant                                                | src/types/trace.ts:8 (TraceOptions.grid)                                     |     – |     0 | medium   |
| D75 | Trace accepts numeric channel keys that its lookup rejects                                                                   | src/types/trace.ts:65 (NumberChannel)                                        |     – |     0 | low      |
| D76 | Approximate trace documentation promises uniform point spacing                                                               | src/types/trace.ts:50 (Run.exact)                                            |     – |     0 | low      |
| D77 | The trace grid limit is documented in points but enforced in intervals.                                                      | src/types/trace.ts:9 (TraceOptions.grid)                                     |     – |     0 | low      |
| D78 | An exact trace can omit a jump at the end of its window                                                                      | src/types/trace.ts:47 (Run.exact)                                            |     – |     0 | medium   |
| D79 | Exact traces erase small jumps inside the window                                                                             | src/types/trace.ts:47 (Run.exact)                                            |     – |     0 | low      |
| D80 | Run's interpolation instructions leave out bends, so a reader interpolates traces wrongly                                    | src/types/trace.ts:37 (Run)                                                  |     – |     0 | low      |
| D81 | A sampled trace draws a slope into a known jump at the window end                                                            | src/types/trace.ts:39 (Run)                                                  |     – |     0 | medium   |
| D82 | A trace covering a single timestamp marks an exact sample as approximate                                                     | src/types/trace.ts:53 (Run.exact)                                            |     – |     0 | medium   |
| D83 | Trace can mix cached values from before a touch with fresh values from after it in one result                                | src/types/trace.ts:73 (Trace)                                                |     – |     0 | medium   |
| D84 | The trace point format gives a left-continuous jump the wrong value at the jump time                                         | src/types/trace.ts:39 (Run)                                                  |     – |     0 | medium   |
| D85 | A pair of square waves yields an exactly representable trace that is marked inexact                                          | src/types/trace.ts:56 (Run.exact)                                            |     – |     0 | low      |
| D86 | Inexact historical traces on the mix grid do not sample on the documented grid                                               | src/types/trace.ts:57 (Run.exact)                                            |     – |     0 | low      |
| D87 | The bends option promises curved stretches that the fitter deliberately samples                                              | src/types/trace.ts:17 (TraceOptions.bends)                                   |     – |     0 | low      |
| D88 | Inheriting the mix grid can return more than the documented million-point limit                                              | src/types/trace.ts:9 (TraceOptions.grid)                                     |     – |     0 | low      |
| D89 | Omitting the trace grid can fall back to 5 ms sampling even when the mix has its own grid                                    | src/types/trace.ts:10 (TraceOptions.grid)                                    |     – |     0 | low      |
| D90 | Channels whose value type is only null qualify as numeric trace channels                                                     | src/types/trace.ts:73 (NumberChannel)                                        |     – |     0 | low      |
| D91 | The trace time limit leaves both endpoints out of its count on the mix-grid path, so a trace can exceed the documented limit | src/types/trace.ts:23 (TraceOptions.grid)                                    |     – |     0 | low      |
