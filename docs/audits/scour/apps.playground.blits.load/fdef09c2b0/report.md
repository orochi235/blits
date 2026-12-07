# apps.playground.blits.load: saturation

Repeated blind reviews of the area `apps.playground.blits.load` (5 files, 617 lines) at the frozen commit
`fdef09c2b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.13. `skulkr scour report apps.playground.blits.load` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.30 |    $0.04 |     2.1 |
|   2 | codex  |        8 |   4 |       11 |   7 |   4 |       14.1 |    3.1 |    21.8% | $0.32 |    $0.06 |     2.3 |
|   3 | codex  |        9 |   4 |       15 |   9 |   3 |       24.0 |    9.0 |    28.1% | $0.36 |    $0.07 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       15 |       24.0 |    9.0 |    28.1% |       – |
| all sources | Chao2     |         3 |       15 |        3.0 |    9.0 |    28.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                 | where                                                    | first | codex | severity |
|-----|----------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | Exported filenames can exceed the filesystem's filename limit                          | apps/playground/src/blits/file.ts:5 (fileName)           |     1 |     1 | low      |
| D2  | Files with valid vector glide bounds cannot be reimported                              | apps/playground/src/blits/load.ts:47 (option)            |     1 |     3 | medium   |
| D3  | Sparse voice or group arrays make load throw                                           | apps/playground/src/blits/load.ts:260 (load)             |     1 |     3 | low      |
| D4  | Moving a backward voice into a span leaves it unplayable                               | apps/playground/src/blits/groupEdits.ts:12 (placedUnder) |     1 |     2 | medium   |
| D5  | Imported groups with empty IDs cannot be selected as owners                            | apps/playground/src/blits/load.ts:173 (group)            |     1 |     1 | low      |
| D6  | Keyframe color numbers silently wrap to a different color                              | apps/playground/src/blits/load.ts:44 (delta)             |     1 |     1 | low      |
| D7  | A voice-only field on an imported group makes the compiler treat it as a voice         | apps/playground/src/blits/load.ts:171 (group)            |     1 |     3 | medium   |
| D8  | An out-of-pass hit or mark makes an editor export impossible to reopen                 | apps/playground/src/blits/load.ts:119 (marked)           |     2 |     1 | medium   |
| D9  | Adding a level can create a duplicate name that prevents reloading                     | apps/playground/src/blits/edit.ts:91 (addLevel)          |     2 |     2 | medium   |
| D10 | A loaded backward span silently drops unrelated edits                                  | apps/playground/src/blits/groupEdits.ts:115 (setGroup)   |     2 |     2 | medium   |
| D11 | Moving a blend into a group can leave the stored voices out of cue order               | apps/playground/src/blits/groupEdits.ts:97 (joinGroup)   |     2 |     1 | low      |
| D12 | Export can suggest a reserved Windows device filename.                                 | apps/playground/src/blits/file.ts:11 (fileName)          |     3 |     1 | low      |
| D13 | Deleting a group leaves other clips waiting on its marks.                              | apps/playground/src/blits/groupEdits.ts:73 (deleteGroup) |     3 |     1 | medium   |
| D14 | Import lets extra span hints overwrite the child's cue fields.                         | apps/playground/src/blits/load.ts:107 (hints)            |     3 |     1 | medium   |
| D15 | Moving a clip into an owner can strand its sibling-scoped anchor.                      | apps/playground/src/blits/groupEdits.ts:98 (joinGroup)   |     3 |     1 | medium   |
| D16 | Moving a blend into a group can reverse its stops                                      | apps/playground/src/blits/groupEdits.ts:97 (joinGroup)   |     – |     0 | medium   |
| D17 | Moving a reverse-playing voice into a span leaves it uncued.                           | apps/playground/src/blits/groupEdits.ts:14 (placedUnder) |     – |     0 | medium   |
| D18 | Adding a level can make a loadable composition fail to reload                          | apps/playground/src/blits/edit.ts:93 (addLevel)          |     – |     0 | low      |
| D19 | A combined reparent and kind change is rejected against the old parent                 | apps/playground/src/blits/groupEdits.ts:115 (setGroup)   |     – |     0 | low      |
| D20 | Renaming a level can duplicate a displayed name when an imported name has padding.     | apps/playground/src/blits/edit.ts:104 (nameFree)         |     – |     0 | medium   |
| D21 | Level validation accepts names that differ only in leading or trailing whitespace.     | apps/playground/src/blits/edit.ts:114 (levelsOk)         |     – |     0 | low      |
| D22 | Turning a backward owner into a span leaves it unable to compile                       | apps/playground/src/blits/groupEdits.ts:113 (setGroup)   |     – |     0 | medium   |
| D23 | A frozen child makes its group look cut at the child's coast                           | apps/playground/src/blits/scoreHeaders.ts:32 (headerOf)  |     – |     0 | medium   |
| D24 | Group headers draw fade ramps with reduced motion enabled                              | apps/playground/src/blits/scoreHeaders.ts:35 (headerOf)  |     – |     0 | medium   |
| D25 | Group headers draw hits before a waiting start anchor resolves                         | apps/playground/src/blits/scoreHeaders.ts:37 (headerOf)  |     – |     0 | medium   |
| D26 | A span's budget marker is late when the span starts partway through its clock          | apps/playground/src/blits/scoreHeaders.ts:43 (headerOf)  |     – |     0 | medium   |
| D27 | Group hit ticks omit hits the playground books late                                    | apps/playground/src/blits/scoreHeaders.ts:61 (hitTimes)  |     – |     0 | low      |
| D28 | Group headers draw a fade at a natural end that has no fade.                           | apps/playground/src/blits/scoreHeaders.ts:36 (headerOf)  |     – |     0 | medium   |
| D29 | Editing a timeline track can erase a distinct nearby keyframe                          | apps/playground/src/blits/keys.ts:52 (stopsOf)           |     – |     0 | medium   |
| D30 | One track's easing edit changes the other tracks at the same time                      | apps/playground/src/blits/keys.ts:57 (stopsOf)           |     – |     0 | medium   |
| D31 | Moving a key discards its steps easing                                                 | apps/playground/src/blits/keys.ts:63 (stopsOf)           |     – |     0 | medium   |
| D32 | A named easing from the timeline prevents reopening the composition                    | apps/playground/src/blits/easing.ts:36 (toBlits)         |     – |     0 | medium   |
| D33 | Color track samples ignore the selected color interpolation rule                       | apps/playground/src/blits/keys.ts:11 (interpolateOf)     |     – |     0 | medium   |
| D34 | Selecting linear on a key can leave the patch's inherited easing in effect             | apps/playground/src/blits/keys.ts:55 (stopsOf)           |     – |     0 | medium   |
| D35 | Inserting keys samples without the patch's default and per-channel easing              | apps/playground/src/blits/keys.ts:19 (tracksOf)          |     – |     0 | medium   |
| D36 | The key timeline hides the patch's inherited easing.                                   | apps/playground/src/blits/keys.ts:34 (tracksOf)          |     – |     0 | medium   |
| D37 | A latest query stays visually unmet when a candidate never supplies the requested mark | apps/playground/src/blits/timingLive.ts:84 (lit)         |     – |     0 | medium   |
| D38 | A next query keeps its edge met based on an occurrence it can no longer select         | apps/playground/src/blits/timingLive.ts:85 (lit)         |     – |     0 | medium   |
| D39 | Nested joins light their outgoing edges before their offsets have elapsed              | apps/playground/src/blits/timingLive.ts:71 (lit)         |     – |     0 | medium   |
