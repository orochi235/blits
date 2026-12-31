# The blits playground

A browser app for composing with blits: lay voices out on a score, watch them play on a stage of
dots or letters, and see how each channel folds. It is for learning blits by using it, and for
trying UI ideas meant for apps downstream of blits. What it outputs matters little: a composition
lives in the browser and can be shared by URL, but nothing downstream loads it. There is no
variant mechanism for UI ideas; an idea gets built into the app.

```
npm run playground         # from the repo root: field docs from blits' types, then Vite on :: port 4881
npm run playground:smoke   # build, then play every preset for a second in headless Chromium
npm run playground:check   # typecheck, the pure tests and the smoke run
npm run stories -w @blits/playground   # forge stories for the widgets, on port 4882
npx vitest run apps/playground/test    # the pure modules
```

blits comes from the repo's own `src/index.ts` through the `@msb235/blits` alias, never the built
`dist`, and app code imports itself through `@pg/*`. The docs site also mounts it, at
`/playground/`, through the `Playground` component in `src/Playground.tsx`, and builds its field
docs before it builds. `scripts/docs.mjs` pulls the doc comments of blits' specs and options (`VoiceSpec`, `Handle`,
`Mix`, `MixOptions`, `BookOptions`, `SpanHints`, `OwnerSpec`, `SpanSpec`, `FitResult`, `KeysOptions`,
`WaveOptions`, `SeekOptions`, `FadeOptions`, and the options `spring`, `glide` and `tween` take) out
of blits' types into `src/generated/docs.json` (gitignored), which the panels show as tooltips on
each field.

## The screen

The stage is top left, with a dots/letters switch above it and, beside the switch, the columns and
rows or the text; clicking a subject picks it for the inspector. Tab to the stage and use the arrow keys to move
between subjects, Home or End to pick the first or last, or Escape to clear the pick. Beside the stage are the diagrams,
on four tabs: **Flow**, **Timing**, **Both**, and **Desk**. The right column runs the full height and
has three tabs: **Plots**, the inspector; **Voice**, which holds the selected voice's or group's
panels and below them the composition's levels, mix, and fold rules; and **Events**, what the score
knows and reports. Selecting a clip, on the score or in any diagram, opens Voice. Dragging the right
column's edge, or focusing it and pressing the arrow keys, sets its width, which labkit's `Split`
clamps so the stage and diagrams keep room; the width, like whether the score's tracks are open and
whether Both shows port labels, is kept per viewer through labkit's `Persistence` over
localStorage. The score fills the bottom under the stage and diagrams, with the transport above it: play and pause, loop, rate, a choice of how a
scrub back moves the mixes, step back and step forward one frame, the live switch with, in live mode, an `over`
that ramps a rate change (`transport.ramp`) and fades a **mute** (`mix.mute`), and a slider per level.
Blank, `over` sets a rate at once and mutes over each voice's own `fade.out`.
The full mix and every solo play on one blits `transport()`, synced at each animation frame's time, so
the rate is the transport's: the debug panel shows it and can set it, and at 0 the score holds. Pausing stops the syncs, and
playing again calls `rebase()`. The score runs on mix time. A scrub ahead is `transport.seek`, which jumps
there at a rate of 0, so stepping forward works while the score holds. A scrub back either replays from 0, rebuilding the mixes and doing
again what the host did (each sync at its time, each rate change, each rebase), which shows exactly what playback
showed short of live changes; or calls blits' `transport.seek`, which restores from the history the transport keeps,
the rate recorded then included. By `transport.seek`, the transport shows its `now` and `seq`. Either way the
inspector labels each channel with blits' `assess` answer for the picked subject: `exact`,
`stepped`, or `held`. Space plays and pauses from anywhere but a text field, a menu, or a control
that uses Space itself: a clip or group header on the score and a strip on the desk select theirs
instead, a focused button is pressed, and a focused list that overflows scrolls. On a tab, Space plays rather than
pressing it. While playing, losing window focus lowers mix gain over 400 ms and then suspends
playback. Focus resumes playback and raises the gain over 400 ms. Reduced-motion mixes snap to
the target gain. The header
holds the preset menu, the title and the length.

These composition edits go through the same history as every other, so undo, storage and share cover
them, and `src/blits/edit.ts` holds each one to the `MAX_*` caps `load` enforces. Switching the
stage's kind starts from 12 by 6 dots or the text `blits`. A level's name must be unique and not
blank, and its bounds may not cross; its value is held inside them. Each of these fields commits on
Enter, on leaving it, or once typing rests for 800 ms, so a burst of typing is one undo step, and
Escape puts back what it held; so do the booker's tag and read-ahead, every field of the mix, fold
rules and announced marks panels, the stage's `place`, and the live retarget and push. An expression
row in the voice, group and patch panels, the anchor included, commits on Enter or on leaving it,
never at a rest, since half-typed code would be compiled or refused at each pause. A number field
left blank puts back what it held. A code pane commits on Cmd/Ctrl-Enter or leaving it, and Tab
indents: Shift-Tab, or Tab after Escape, moves focus on. Every other text and number field, the
transport's included, is weasel's and commits the same way. Removing or renaming a level an
expression names is allowed: the expression then reads 0, with no error.

## A composition

Plain data, in `src/blits/composition.ts`:

```ts
interface Composition {
  version: 1;
  title: string;
  stage: { kind: 'dots'; cols: number; rows: number } | { kind: 'letters'; text: string };
  length: number;                        // ms the score shows
  levels: { name: string; value: number; min: number; max: number }[];
  voices: Voice[];                       // cue order, which is fold order
  groups?: Group[];                      // owners and spans; see Groups
  blends?: Record<string, Expr>;         // by role: the signal `mix.blend` splits; see Blends
  announced?: { name: string; at: number; score?: string; tags?: string[] }[];  // `mix.announce`
  mix?: { stepMs?: number | 'off'; maxDt?: number; reduce?: boolean; lanes?: boolean };
  book?: { ahead?: number; clock?: { rate: number } };  // the Events tab's booker: read-ahead, ms, and its own clock
  rules?: Partial<Rules>;                // each channel's fold rule, where it differs from the default
  place?: Expr;                          // `(s, t) => [x, y]`: where a subject stands, in dots; see below
}
```

`place` moves subjects off their grid places: given a subject and the score's ms, it answers the
column and row it stands at, fractions and places off the stage included, such as
`(s, t) => [s.col + Math.sin(t / 500), s.row]`. The Player writes each subject's place into the
array the mixes are `plot`ted on and calls `moved()` before every sync and seek, so `around` reads
where a dot is now; the stage draws `offset` from it, and picks by it. An answer other than two
finite numbers keeps the subject's grid place. The stage bar edits it; `load` refuses code longer
than `MAX_PLACE` characters.

`mix` holds the `MixOptions` every mix of the composition is made with; the Voice tab's mix panel
edits them. Unset, `stepMs` is one frame and the rest are blits' defaults.

`rules` picks each channel's fold rule, from which `kitOf` in `src/blits/kit.ts` makes the kit
every mix, wave, and flow node reads. A number channel takes `sum`, `mul`, `max`, `min`, `norm`, `mean`, or `last`, and `turn` also
`angle`, which adds the short way round; `sum`, `mul`, `max`, `min`, and `norm` take `bounds`; `offset` folds
its two numbers alike, so not by `last`; `rulesFor` in `src/blits/kit.ts` holds which channel takes which; `color`
replaces, averages, or blends by any of blits' blend modes (`multiply`, `overlay`, `hue`, and the
rest; `BLENDS` in `src/blits/kit.ts` lists them) over the subject's base color, as a `color` (straight across OKLab, as light mixes) or an `ink` (round the
hue, for colors that stand for something). The stage lays every color pose over the base color,
so a faded color fades from it rather than from black. The fold rules panel has a row per
channel: its rule, a `bounds` switch whose lower and upper bound show on a row beneath while it is
on, the kind where it says more than the rule (offset's `vec(2, sum)`, or the power in `norm(2)`), and, for a channel that
differs from blits' default, its name in the accent color and a button back to the default.

A `Voice` carries blits' own `VoiceSpec` field names (`start`, `rate`, `seek`, `stepMs`, `catchUp`, `loop`, `stagger`, `target`,
`freeze`, `weight`, `fade`, `role`, `from`, `anchor`, `tags`, `score`, `hits`, `marks`), so the voice panel teaches the real spec, plus
an `id`, a `name`, a `hue`, a `patch`, the `owner` group it plays under, and the `hints` a span
reads. A `PatchSource` is one of:

| `kind`                       | Holds                                                                  |
|------------------------------|------------------------------------------------------------------------|
| `keys`                       | `period`, `stops` (blits `Keyframe`s of the pose), an optional `ease`, and per channel an `easeBy` curve and a `delayBy` wait |
| `fn`                         | `period`, the channels it `writes`, and the source of `at`, `state`, `step` |
| `wave`                       | `period`, `shape`, `cycles`, `phase`, and a `depth` for each one-number channel; it swings around the kit's rest |
| `spring`, `glide`, `tween`   | the `channel` it moves and its `opts`; a tween also takes an `ease`    |

An `Expr` is `{ code }`, the source of a function: `(s) => …` over a subject for `stagger` and
`target`, or a signal for `weight`, such as `slew(level('mouse'), { riseMs: 150, fallMs: 900 })`.
It is compiled with `new Function` in a scope holding `slew`, `lag`, `peak`, `gate`, `share`,
`input`, which a signal of your own built on a level needs (`input((s, set) => …, [level('x')])`)
for a seek back to replay the level as it was,
`level(name)`, which reads the composition's level of that name (0 for a name it lacks), and
`around(r, { ease })`, blits' `mix.around` over a circle of `r` dots centered on the stage's pointer. A throw
inside the returned function rests that call and is counted. A faulted blend selector contributes
nothing from any member for that subject. The field shows the count and the first message, so one
bad subject cannot take down a frame. A syntax error is marked on its line,
found by parsing with acorn because V8's stack does not carry it.

Eases are stored as data blits can keep: a CSS name, a named Penner curve such as bounce or elastic, or
`{ bezier }` points. An unrecognized picker function leaves the stop's old ease in place.

A subject is `{ index, row, col, x, y, char }`, with `x` and `y` from 0 to 1. Dots fill `row`, `col`,
`x` and `y`. Letters fill `index`, the letter's place in reading order, and `col`, its column on screen
from the left, which `place` and `around` read. The two differ only in right-to-left text, which
is laid out as a browser would, mixed directions included (`bidi-js`), and whose letters also have
`rtl: true`: stagger by `s.index` to follow the reader, by `s.col` to cross the stage. Each letter is
drawn in a cell of its own, so joined scripts such as Arabic show their separate forms and are not
supported.

## Marks, hits, and events

`announced` holds the marks the composition puts on a score: `compile` calls `mix.announce(name,
{ at })` for each on every mix before it cues, so `{"start": 0, "anchor": {"start": {"with": "beat"}}}` waits for one. A
voice's `anchor` is blits' `Placement` as data, typed as JSON in the voice or group panel and
checked by `placementFault` in `src/blits/anchor.ts`, which `load` uses too: `start` or `in`, and
`out` or `end`, each a time or an anchor by `of` and `mark`, `after`, `with`, `before`, `all`, or
`any`, selecting by name or by a query of `name`, `tag`, `writes`, `score`, and `resolver`. A
voice's `hits` are events at voice ms into each pass, each event a string; a group's are at ms on
its own clock, once. Its `marks` name times inside it the same way, `{ "peak": 400 }`, which an
anchor names by `of` and `mark` beside the five; blits reaches each once, on the first pass.

The `Player` keeps an `EventLog` (`src/blits/events.ts`) on the full mix: a booker made with
`mix.book` against the host clock, reading `book.ahead` ms ahead (100 unset, at most 5000), which records every mark and hit it is handed and
strikes one out when blits takes the booking back; and what `mix.drain` returns after each frame.
An fn patch sends with `set.send(event)` in its `at` or `step`. Each list keeps its newest 200,
and starts over when the mixes are rebuilt. With a tag set, the booker and the drain take only
voices and groups carrying it, and the rest of what was sent is drained and thrown away.

`book.clock` gives the booker a clock of its own in place of the host's, as an audio clock is:
it runs `rate` times the host's (above 0, up to 4), and the Events tab's "jump" button moves it
500 ms on, as a suspended audio context comes back late, past the 50 ms at which blits' booker
starts over from the clock's reading. The booked list's times are on that clock.

## Blends

A role named in `blends` is cued with `mix.blend(members, by, spec)` instead of a `cue` per voice:
its voices' weights are shares of the one signal, each voice a stop spaced evenly from 0 to 1 in
cue order, and each voice's own `weight` goes unread. Each member is a `BlendMember` carrying its
own `patch`, `name`, `tags`, and `hits`, so it answers to its own name in an anchor; `mix.blend`
takes one spec for everything else, so that is held the same on every member: `src/blits/blend.ts`
makes an edit to one member on all, and gives a voice that joins what the others share. A member
loaded with a shared field that differs errors on its `role`. The members are cued together where
the first sits. A solo cues the same blend with the same selector shares, timing, and marks.
The siblings still run their patches with their original shares, and their pose contributions are muted.

## The kit

One kit, `src/blits/kit.ts`, drives both stages, so any composition plays on either.

| Channel   | Fold                      | Dot          | Letter          |
|-----------|---------------------------|--------------|-----------------|
| `offset`  | `vec(2, sum())`           | moves        | slides, lifts   |
| `turn`    | `sum()`                   | turns a tick | tilts           |
| `scale`   | `mul()`                   | size         | size            |
| `color`   | `ink(last())`             | fill         | tint            |
| `opacity` | `mul({ bounds: [0, 1] })` | alpha        | alpha           |
| `glow`    | `max()`                   | halo         | halo            |

## Groups

A `Group` is an owner (`mix.owns`) or a span (`mix.span`), with blits' own field names:

```ts
interface Group {
  id: string; name: string; hue: number;
  kind: 'owner' | 'span';
  owner?: string;                        // the parent group's id; groups nest
  start: number; rate: number;          // a span's rate is 0 or more
  seek?: number;                         // where its clock starts; unset: 0
  weight: number | Expr;
  fade: { in?: number; out?: number; ease?: Easing };
  freeze?: 'before' | 'after' | 'both';
  anchor?: Placement;
  tags?: string[]; score?: string;
  hits?: Hit<string>[];                  // at ms on its own clock, booked once
  marks?: Record<string, number>;        // named, at ms on its own clock
  hints?: Hints;                         // read only when the parent is a span
  span?: {                               // only on kind 'span'
    duration?: number; priority?: Strength; order?: Order; share?: number;
    spill?: 'instant' | 'overrun';
    fit?: FitStep[];                     // unset: blits' default fit
  };
}
type Hints = { faster?: number; slower?: number; overlap?: boolean; ballast?: boolean; priority?: Strength };
```

An owner plays what it holds on its own clock, and its `rate`, `weight` and `fade` multiply into
theirs, so it places, times and fades them as one. Below rate 0 that clock runs back from its
`seek`, and each member plays backward from its end to its start, where it leaves; the score
draws a member there and marks the group `backward`. A group's `tags` and `score` are its own,
not its members': a query, a booker, or a drain by tag selects the group alone. Its hits are
notches on its header bar, where its clock reaches each from its `seek` until it ends, and none
while it runs back, since blits books none then. A span is an owner that lays its children out
in `order` and fits them into its `duration`. A child's `hints` say how it may give way: play up to
`faster` or `slower` times its rate, run alongside the one before (`overlap`), or be skipped
(`ballast`).

A fit is a list of steps that compiles to blits' `pipe(...)` of them, tried in turn until the
children fit, so a fit does nothing to a span inside its budget:

| Step             | blits        | Does                                                       |
|------------------|--------------|------------------------------------------------------------|
| condense         | `condense()` | starts `overlap` children sooner, toward all at once       |
| shed             | `shed()`     | skips `ballast` children, latest first                     |
| overrun          | `overrun()`  | lets the span run past its budget, up to `cap` times it    |
| conclude         | `conclude()` | skips every child                                          |
| code             | your function | `(span, kids, plan) => plan`, with `plain` and `layout` in scope; a throw keeps the plan it was given |

Before any step, blits retimes every child toward the budget within its `faster` and `slower`.
The editor's presets are blits' default (condense, shed) and `lax` (condense, shed, overrun).

`voices` stays in cue order. A group sits just before its first member, directly or through a
nested group, and a group with no members sits at the end; `rowsOf` in `src/blits/groups.ts` gives
that order, and `compile` cues depth-first in it, each group before what it holds, so blits sees
the order the score shows. A span lays out its children in that order too. Every solo mix cues
every group, so timing and fits match the full mix.

blits refuses some trees, and the playground meets each before blits sees it:

| blits refuses                                  | The playground                                           |
|------------------------------------------------|----------------------------------------------------------|
| a span child with a `start` or a start anchor  | joining a span sets `start` to 0 and drops the start anchor; the score does not drag its body; one set by hand is a field error |
| a span child that never ends                   | joining a span makes `loop: true` one pass; a motion voice keeps a field error on `patch` |
| an owner, not a span, held by a span           | the `owner` menu does not offer it, and `load` refuses it |
| a `loop` on an owner                           | groups have no `loop` field                              |
| a span cued at a rate below 0                  | its rate slider stops at 0, and one loaded below is a field error on `rate` |

`load` also refuses an unknown `owner`, a cycle, and more than `MAX_GROUPS` (16). A group with
errors is left out with everything under it, each member erroring on its `owner`.

## The score

One lane per voice and per group. `ScoreLanes` knows only clips, headers and links between clip
edges; `src/blits/score.ts` turns voices and groups into them and the widget's edits back into
voices. A clip's length divides by its rate, and by every owner's above it. A group's lane is a
header, and its members sit under it, indented one step per depth.

| On the clip            | blits idea                    | Editing it                                               |
|------------------------|-------------------------------|----------------------------------------------------------|
| clip body              | `start`                       | drag sideways; locked while anchored                     |
| sloped ends            | `fade.in` / `fade.out`, mix ms at any rate | drag the slope's top corner                 |
| dividers inside        | passes of the period          | drag the right edge, snapping to whole passes: `loop`    |
| a shorter clip, "· backward" after the label | a `seek`, or a rate below 0: what is left to play from where it starts, back to 0 at a rate below 0 | drag the right edge, snapping to what each whole `loop` leaves: `loop`, the fewest that leave that much; the voice panel for the rest |
| arrow at the end       | `loop: true`                  | drag it, right as well as left, to the whole pass it should end after: `loop`, snapping to the nearest, or to the stops a clip that starts partway has; a click, or Enter on it, for `loop: 1` |
| thin bar under it      | stagger spread, first to last | none; `stagger` is an expression                         |
| hatched extension      | `freeze`                      | the clip's menu                                          |
| shared color bracket   | `role`; "· blend" after the label where `mix.blend` cues it | drag a lane label onto another's, or the clip's menu |
| dashed link            | `anchor`, where it names one voice or group, from a voice or a group header | Alt-drag from the body (the start) or the right edge (the end, whether or not it has passes to edit), or from a group header's bar (its nearer edge), onto the drawn bar of another clip or header, which takes the nearer of its edges: its end for `after`, its start for `with`, and its start wherever one that never ends is hit; the voice panel for the rest |
| dotted link, close dots | an `all`: one link from each voice it waits on | the voice panel; an Alt-drag from the edge replaces the join |
| dotted link, wide dots | an `any`, or a query by `tag`, `writes` or a `resolver`, less a name's `first` that only one voice or mark answers: one link from each voice it could wait on | the voice panel; an Alt-drag from the edge replaces it |
| notch on the top edge  | a hit, every pass             | the voice panel                                          |
| labeled line across it | a mark placed inside it, where blits put it; a link to it lands there | the voice panel |
| dotted line down the score | an announced mark, named on the ruler | the Events tab                                 |
| header bar             | a group, from its start to its end, sloped by its `fade` | its chevron folds its members away; click to select |
| clip cut at a group's end | a member still playing when a group above it ends, sloped by that group's `fade.out` | the right edge stops at the cut; dragging it left snaps to whole passes before it |
| budget line, red hatch | a span's `duration`, and `result.over` past it; "fell" when `spill` decided | the group panel |
| clip under a span      | where the fit put it, ×1.5 after the label for a fitted rate | locked; the span places it |
| dashed outline         | a child the fit skipped, at its natural length | none                                    |

A clip's menu, the more button (three dots) beside its label once it is selected, sets the hatch and groups it with
another lane's voice or out of its role. Every handle takes keys too: the arrow keys move a body
or a fade 100 ms, 1 s with Shift, and a right edge one pass; Enter or Space selects a clip or a
header, and folds from its chevron; the ruler scrubs with the arrow keys, Home and End.

Under a span, the right edge counts passes at the current fitted rate. On release, the score
redraws the clip at the rate from the new fit.

A voice whose period is 0, an aperiodic `fn` or a motion voice, has no passes, so its right edge
does not drag. A voice at rate 0 never ends, and neither does one cued backward that loops for
good, which has no end to start from. A voice backward with a `seek` stops growing at its right
edge once the loop reaches the seek.

A clip is drawn from what the compiled mix says of its voice (`mix.timing`) and where it put the
voice's marks (`mix.marks`), at its first frame, at 0. So the score draws the fit blits made at cue,
and a voice anchored to one cued after it where blits places it at that first sync. `clip.ts` in
`src/blits` works out no clock of its own. The Timing tab's `timing.ts` beside it is another thing:
it reads what waits on what from the composition. A voice that failed to compile is drawn at its own
start, one pass long, to move but not to loop.

The dotted links come from `timingOf`, so the score and the Timing tab agree on which voices an
anchor could wait on. A link is `all` only when every step from the anchor to that voice is an
`all`; a query inside an `all` still picks one voice, so its links are `any`. A group at the far end of
a join draws its link as a voice does; a mark draws none. A link drag starts and lands on
clips and group headers alike.

## The flow

The diagrams' Flow tab draws the composition's signal flow, top to bottom: levels, the signal ops and
expressions they feed, the groups and voices, each group feeding what it holds, the channels each voice writes with the rule each
folds by (its `kind` in the composition's kit), and the pose. A `stagger`, `target` or `weight` a voice sets as an
expression is a step on the voice's way to its channels, in the order `target`, `stagger`, `weight` (who, then when, then how much), with the
expression feeding into it; a group's `weight` is a step on the way to what it holds. In the Both tab a group drawn
as a box takes its steps' inputs itself. Named nodes wear a title bar; clicking it folds the node to the bar. `flowOf` in `src/blits/flow.ts` builds it from
`describe()` of the composition's mix, compiled afresh (`src/blits/outline.ts`), for who holds what, what each voice writes and
each channel's `kind`, and from the composition for the rest, finding the levels and signal calls in each `weight`, `stagger`
and `target` with acorn; `FlowDiagram` draws it with `@weasel-js/diagram`. A voice or group that failed to compile, or a
level an expression names that the composition lacks, is outlined red. Clicking a channel shows its
fold: everything that reaches it, and the rest it folds from, under a breadcrumb back.

## The timing

The diagrams' Timing tab draws what waits on what. An edge runs from each voice, group or
announced mark an anchor names to what it places, labeled with the mark it sets and how: `start
after +200 ms`, `out with`, `in its coast`. An `all` or `any` is a node its anchors feed. A query
that selects among voices (`{ tag }`, `{ writes }`, a `resolver` with more than one to pick from) is a node too, fed by a dashed
edge from every voice it could pick. A name no voice or group has is a mark, with the time the
composition announces it, or `when the host announces it`. An owner or span is a box around what it
holds, boxes nesting as the groups do; a span's children are chained by a dashed edge, `then` under
`queue` and the share under `stagger`. A voice no anchor starts says where it starts, and a
`role` is named on its voices: a box holds one thing, and a voice has both an owner and a role.

`timingOf` in `src/blits/timing.ts` builds it from the composition alone. `lit` then reads the
player's full mix each frame: a voice or group still `pending` has a dashed outline, one playing a
heavy one, one `done` a faint one, and an edge is dim until what it waits on has happened. What each
anchor and each span's child waits on, and when that answers, is `mix.waits`' to say. An edge that
sets a mark is met when its anchor has answered and its own voice has passed that mark, one into a
join when its member has answered, and one into a query when the mark it could pick has passed.

## Both

The diagrams' Both tab draws the flow and the timing as one diagram: every node of either, the
flow's edges in blue and the timing's in amber, lit as the Timing tab lights them. A voice or group
carries both details, what it plays over where it starts. Owners and spans are the timing's boxes,
so the flow's edge from a group to each thing it holds is left out; a group's weight still feeds
its box. `bothOf` in `src/blits/both.ts` merges `flowOf` and `lit(timingOf(…))`.

It is one diagram rather than the two views side by side, linked by selection: the column is too
narrow for two, and stacked they halve each other's height. One layered layout ranks both kinds of
edge, so what waits on a voice sits below it, above the channels it writes.

## Editing the diagram

The Both tab's **edit** box makes the diagram an input. Each voice and group shows three dots, and
each level, signal, whole `weight` and mark one; dragging a dot onto another is an edit, through
the same history as every other, so undo, storage and share cover it:

| Drag                                                      | Becomes                                              |
|-----------------------------------------------------------|------------------------------------------------------|
| a level's, signal's or `weight`'s bottom dot (blue) onto a voice's or group's top dot (blue) | its `weight`, the source of that signal; for a voice in a blend, the blend's signal |
| a voice's or group's left dot (start) or right dot (end), amber, onto another's left or right | the second's `start` or `end` anchored `{ with }` the first's start or `{ after }` its end, dropping its `in` or `out`; the first by `name`, with a `resolver` or a `tag` where the name alone could come to mean another |
| a mark's bottom dot (amber) onto a left or right dot      | that `start` or `end` anchored `{ with }` the mark, named as above |

A **port labels** box beside it, off by default and remembered in this browser, names each dot by
its job (`weight`, `start`, `end`, `signal`, `mark`).

A drag made the other way, from a top or a start onto a signal or a mark, is read in reverse. A dot
lands only where the edit changes something and `load` accepts the result; a start under a span is
the span's to place, so it takes nothing, as on the score. `wired` in `src/blits/wire.ts` is the
whole rule, and the score's Alt-drag between clip edges writes its anchor through the same
`waitOn` in `src/blits/anchor.ts` and names its source by the same `queryPicking` in
`src/blits/pickQuery.ts`: the plainest query that still picks that source once **announce now**
announces its name, which at the top level is `{ name, resolver: 'first' }`. A signal inside a `stagger` or `target` may be dragged too, since
its source is a signal; a `stagger` or `target` expression as a whole may not.

While editing, nodes drag, and an edit keeps every node where it stood, laying out only what is new.
Where a node was dragged to is kept for as long as the page is open, across tabs and edits, for each
composition opened on its own, but not in the composition, its undo history or a shared link, and it
holds off edit too; **lay out** forgets it. Off edit, every node not dragged is laid out afresh
after each edit, as Flow and Timing do. The editable view passes `enableKeybindings={false}` to
weasel's `DiagramView`, which otherwise listens for keys page-wide and would take Space from the
transport.

## The desk

The diagrams' Desk tab draws the flow as a mixing desk. Each channel the composition writes
is a horizontal bus, running right into a box naming the rule it folds by; each voice is a vertical
strip, its name along the top, with a tap where it crosses each bus it writes and a meter at the
bottom. A group is a bracket over the strips it holds, nested groups stacking upward, and strips
run in the score's order so a group's sit together. Clicking a strip or a bracket selects that
voice or group, as in the other diagrams.

It is live for the picked subject: each meter and tap is lit by the voice's `weightOf`, each
bracket shows its group's, and each bus box prints the folded value (an offset as x, y, a color as
a swatch and its hex). With no subject picked it is drawn unlit. These are the values the inspector
records each frame, so it reads nothing the inspector does not.

`deskOf` in `src/blits/desk.ts` maps `flowOf`'s graph onto `MixerDesk`, so which channels a voice
writes is decided in one place, and `litDesk` lights it from the player's last sample. Strips keep
at least 24 px apart; a desk with more voices than fit grows wider and the tab scrolls.

## The panels

| Panel     | Shows                                                                                   |
|-----------|-----------------------------------------------------------------------------------------|
| Voice     | one control panel in sections (timing, fade, blending, subjects, placement, tags and marks), each row with blits' doc comment on its ⓘ; typed fields commit on Enter, blur or once typing rests, as one undo step, but for code and the anchor's JSON, which commit on Enter or blur alone; `rate` from -4 to 4 and a `seek`, blank for blits' default; for a patch with a `step`, its own `stepMs`, blank for the mix's, and `catchUp`; `stagger`, `target` and `weight` as expressions; an `owner` menu, and under a span the hints, with `start` disabled; with a `role`, a button to blend it, and for a blend its `blend by` signal and this voice's stop in place of `weight`; `anchor` as JSON, with a menu of placements to start from; `tags`, `hits` and `marks` in dialogs that Done writes and Cancel or Escape drops, and `score` |
| Group     | in place of Voice and Patch when a header is selected, one control panel in the same sections: name, kind, `owner`, start and anchor (not under a span), rate, `seek`, weight, fade, freeze, hints under a span; for a span a span section with its `duration`, `priority`, `order`, `share` (for `stagger`), `spill`, the fit steps (add, remove, reorder, presets; a code step in a code pane), and the live `FitResult`; `tags`, `score`, `hits` and `marks` as for a voice |
| Weight    | a number, or a signal expression; a menu inserts common signals                         |
| Patch     | a labkit `ControlPanel`: the kind (switching starts a blank patch of that kind) and its period or channel, then by kind: for `keys` a weasel `Timeline` track per channel, with an `EasingPicker` per key, the patch's ease, and a `ControlMatrix` of each channel's own wait and ease (`delayBy`, `easeBy`), which inherit the patch's until set. A channel that waits the whole period holds its first value until the end, so its keys sit where they were authored, those between its ends dimmed, with a line saying they never play; for `fn` the channels it writes and its code panes; for `wave` shape, cycles, phase and a depth per channel; for a motion a number or an expression per option, written on Enter, with its error under it. An ease is one row: steps or a curve, converting to bezier, and its plot |
| Live      | in live mode only, a labkit `ControlPanel`: weight; `fade` with its `over`, `at` (a mix time or `'rest'`), `deadline` or the picked `subject`, and `rise` (`over` and `deadline` start auto, which leaves blits' default; click the label to set one); `seek`, showing the `Doubt` it answers, with `state: 'keep'`; the `rate` setter and `ramp`, which take a rate below 0 for both voices and groups; and for a motion voice a per-subject `to` (a glide's `velocity`, by `push`). A selected group gets the same on its handle in every mix, less `to`, and fades only as a whole |
| Events    | the announced marks, to add, name, time, and remove; in live mode, `announce` a name now; whether to book and drain only one tag, and which, kept while it takes all; how far ahead the booker reads, 100 ms unless set, and typing 100 unsets it; then `mix.marks` for the running mix, those reached newest first and then those to come soonest first, and what `mix.book` handed over and what `mix.drain` returned, each newest first; each mark and booking with its score |
| Levels    | per level, its name, value, min and max, and a remove button; add level                  |
| Mix       | `stepMs` with a switch for a fixed step, `maxDt` with a switch to cap it, reduced motion, and lanes |
| Fold rules | a row per channel; see [A composition](#a-composition)                                  |
| Inspector | for the picked subject, a plot per channel over the last 3 s: each voice alone thin, the mix thick; then each voice's `weightOf`, and each enclosing group's |
| Read back and ahead | under the inspector, for the picked subject in the full mix: whether it is `atRest` and the mix `inert`; a slider of ms back from the mix's `now`, and the pose `project` reads there with each channel's `assess`, or why it cannot; and `trace` over the next 1000 ms (or as set) of each one-number channel, drawn, with whether the run is exact or read on a grid. A composition whose code calls `around` keeps no history, so it projects back only where blits can say without it |

Each error shows under its field's row; one on a `cue` or an `anchor`, or on a group's `start`
under a span, which hides that row, is listed at the top of the panel. Two voices or groups with one name are an error on
the second one's `name`, since anchors find them by name. "add group", a menu beside "add voice", adds an
owner or a span; deleting a group moves what it held up to its parent.

## How it runs

- **Compile.** `compile` (`src/blits/compile.ts`) is pure: a composition and its subjects in, the
  full mix out, with handles and patches by voice id, a solo mix per voice for the inspector, and
  errors by field. A voice with errors is left out; the rest still play. Every edit recompiles and
  replays to the playhead.
- **Play and scrub.** The `Player` (`src/blits/player.ts`) puts the full mix and every solo on one
  blits `transport()` and syncs it at each animation frame's time, pulling every subject every
  frame, in every mix. It records what the host did to the transport (each sync with its time,
  each rate change, each rebase, each seek ahead), and cuts that record back on a seek back. Scrubbing
  ahead is `transport.seek`; scrubbing back either rebuilds and does the record again from 0,
  because a stateful signal or a spring reads each frame's gap, or calls `transport.seek` where the
  transport's scrub choice says so, falling back to the replay where history cannot reach. A seek
  lands at the end of a frame, so a live change made at a frame shows when seeking to it, a frame
  sooner than play showed it. Because every subject is met every frame, a voice's `catchUp:
  'fresh'` changes anything only when the voice starts partway through a frame and its `stepMs`
  is shorter than one: it skips the steps from its start to that frame. A subject waiting out a
  `stagger` is already met, so it steps the same either way.
- **The debug panel.** With `?panel` in the address, blits' debug panel mounts over the page. The
  Player's mixes are named `playground` and `playground · solo <voice>`; a compile the app is
  done with, the Player's last one, the score's and the tracks', is `close`d, so the panel lists
  only what plays. When anything but the Player moves the full mix's clock (the panel holding,
  stepping or seeking it), the Player sees it as the clock not landing where `mix.time` said its
  own sync would, and follows: the score's playhead shows the mix's `now`, the solo mixes are
  brought to it, and the score does not loop, so a hold outlasts the composition's length. Freed,
  play carries on from there. An edit, or a scrub back by replay, rebuilds the mixes while held, and
  the panel holds the rebuilt mix of the same name at the rate it held once the rebuild is done.
- **The inspector reads only public API.** Each solo mix plays one voice and is read with `probe`;
  blits exposes no per-voice contribution, and the playground does not reach inside for one. The
  Player records the picked subject's history as it steps, so a plot never replays anything.
- **The pointer.** A composition whose code calls `around` plots every subject at its column and
  row, or where `place` puts it, so `around`'s radius is in dots, and its circles follow the pointer over the stage; a move
  while paused reads the frame shown again (`touch`, then `pull`). A weight that is `around(...)`
  itself is handed to blits unwrapped, so its voice is bounded; wrapped in another signal it plays
  unbounded, to the same values. `around` is not an input signal, so a scrub back reads it with the
  circle where the pointer is now (`src/blits/pointer.ts`).
- **Levels.** A slider move is not recorded into the composition. It survives rebuilds, so a scrub
  back replays it at the slider's current value, and it is dropped when the composition's own value
  for that level changes or the level goes away.
- **Recording level moves.** With the transport's record switch on, a slider dragged while the
  score plays records its moves into the level's `moves` (`{ at, value }` at score ms, at most
  `MAX_MOVES`), each drag one undo step that replaces what it recorded across. A backward scrub starts a new
  pass, and later passes win where they overlap. A loop records the held value across the seam.
  At the move limit, the new take has priority, and samples are thinned across the recording
  while keeping its endpoints. The Player sets each
  level from its moves before every sync and seek, holding a value until the next move and the
  level's own value before the first, except while a slider holds it; the drag that records lets
  go at its end. A level's "clear moves" button drops them (`src/blits/moves.ts`).
- **Live mode.** While the transport's live switch is on, the live panel acts on the running
  handles instead of the composition. A change reaches the voice in the full mix and in every solo
  mix, where it plays silent but keeps time for anything anchored to it; a weight lands only where
  the voice is heard. A badge says the changes are in force; the next edit drops them, and so does a
  backward scrub by replay, while one by `transport.seek` plays them again.
- **State.** The current composition is kept in `localStorage`; undo and redo (Cmd/Ctrl-Z,
  Shift for redo, outside a text field, which keeps its own) use labkit's pure undo-stack
  functions. Share, on the Voice tab, copies a link carrying the composition as base64url of its
  UTF-8 JSON in `#c=…`, or shows it to copy by hand where the clipboard refuses; the app loads it
  once and clears it from the address bar, so a reload keeps later edits. Every loaded composition, from a link or from
  storage, passes `load` (`src/blits/load.ts`): a wrong `version`, a missing field or a size past
  the `MAX_*` caps in `composition.ts` falls back to the default preset rather than a blank page.
  Save, beside Share, downloads the composition as `<title>.blits.json`; Open loads such a file
  through the same `load`, as one edit undo takes back. A link or file it refuses is named above the
  panel tabs until something else is asked to open, or, for a link, until the address no longer holds it.

## Presets

One `Composition` per file in `src/blits/presets/`.

| Preset          | Shows                                                         |
|-----------------|---------------------------------------------------------------|
| stagger wave    | `stagger` as an expression of column, with `fade.in`; the default |
| crossfade       | two voices in one `role`, weight handed between them by a level |
| blend           | three voices in one `mix.blend`, split across the stage by column and slid by a level |
| spring retarget | `spring` on `offset`, retargeted from live mode               |
| freeze handover | `freeze: 'after'`, the next voice's start fading the last out |
| pointer glow    | weight as `slew(peak(around(3), level('mouse')))`: the higher of the pointer's circle and a level, risen over 150 ms and let go over 900 |
| bounded glow    | weight as `around(6, { ease: 'ease-out' })` over 960 dots, following the pointer; the shimmer beneath plays on every dot |
| fold rules      | one delta through `sum`, `mul` and `max`                      |
| owner fade      | an owner fading three voices in and out as one, its weight a level |
| span fit        | 2.9 s of voices in a 2 s span: one sped up (`faster`), one alongside (`overlap`), one shed (`ballast`), and 100 ms over, inside `overrun`'s 1.2 cap |
| marks and hits  | a voice tagged `lead` with two hits a pass and a mark `peak` inside it, one voice anchored to `peak`, one to its `coast` by tag, one waiting on the announced mark `beat`, and an fn voice that sends its pass number |
| anchors         | one voice waiting on an `all` of a voice and the mark `beat`, one on an `any` of a voice and a tag query, a queue span anchored after the first, and a voice anchored to the span's `end` |
| backward        | one sweep three ways: forward, cued at rate -1 from its end, and cued with a `seek` halfway through a pass |
| logo            | the site's rail logo: the word lit on its sign, its hues on a clock of their own, and the `hover` level, standing in for pointing at it, running a rainbow and a halo round the pointer |

## Widgets

`src/widgets/` holds `ScoreLanes`, `ExprInput`, `CodePane`, `ChannelPlot`, `FlowDiagram`, which draws the flow, the timing and both at once, and `MixerDesk`, which draws the desk. They are written to
move to weasel later: plain props, CSS modules on weasel's theme tokens, a forge story each, and
**no imports from blits or from `@pg/blits` in the widgets themselves**. Stories may use the adapters in `src/blits/` and `src/app/` to exercise the same behavior as the playground.

## Tests

`test/` is vitest in a node environment, over the pure modules only: each patch kind compiled from
a composition gives, to the bit, the poses the matching hand-written `cue` gives, and an owner or
span the poses of hand-written `owns` or `span`; each fit-step list matches its `pipe(...)`; a scrub back over
a stateful voice lands on the pose continuous play showed; the score round-trips voice to clip to
edit to voice; a bad expression errors on its field while compile still returns; a composition
edit stays inside what `load` accepts; every preset round-trips through a file; a past frame reads back by `project` as play showed it, and a linear keys voice traces exactly; a drag between two diagram dots makes the edit it describes or none; every preset compiles and plays clean. The smoke run covers
the rest in a real browser, failing on a console error, a page error, or a blank stage, flow, timing, both or desk diagram; `--shots <dir>` keeps its screenshots, which otherwise go to a
temp directory removed on exit.

The root `npm run check` lints the playground and runs its tests, but leaves out its typecheck and
smoke run, as it does the site's: the release workflow deletes `workspaces` before `npm publish`
runs `check`, so a workspace step there would fail the release. `npm run playground:check` runs
the typecheck, the tests and the smoke run.

## Not in this version

- A rate below 0 on a span, which blits refuses at its cue.

## Chosen while building

The keys timeline samples authored offset curves through the engine’s path sampler, including easing overshoot.

Pointer position and authored places use the same dot pitch on a line. Moving above or below it changes the row that pointer circles read.

A zero-duration keys patch is a constant pose and can be reopened from a score file or link.

Calls made while building, each the owner's to overturn, with how to reverse it.

- **The diagrams sit beside the stage and the panels' tabs in the full-height right column**
  (2026-11-05), read from the owner's "swap the left sidebar contents with the panel between it
  and the stage", where there is no left sidebar. Reverse it by swapping `DiagramTabs` and
  `PanelTabs` in `App.tsx`.
- **The right column is labkit's `Split`, not ui's `ResizeHandle` beside a `Sidebar`** (2026-11-05):
  this is a labkit app, and `Split` clamps against the content's floor and brings its own keyboard
  seam. It starts at 440 px and keeps 280 to 960, leaving the stage and diagrams at least 560.
- **The Both tab is one diagram with both kinds of edge**, not the two views linked side by side
  (2026-10-17). Reverse it by replacing `BothPanel` with a `FlowPanel` over a `TimingPanel`,
  sharing `selected`.
- **Editing is the Both tab behind an edit checkbox**, not a tab of its own, and Flow and Timing stay
  read-only (2026-10-17). Reverse it by giving those panels the same `FlowDiagram` editing props.
- **A port's meaning is its compass side**: a voice's or group's top takes a weight, its left is
  its start, its right its end; a signal or mark gives from its bottom. weasel's default ports are
  kept so layout is unchanged; the unused ones are hidden (2026-10-17). Reverse it by giving nodes
  their own `ports` in `FlowDiagram`, and rewriting `roleOf` in `src/blits/wire.ts`.
- **Dragged node positions last the page's life**, outside the composition and its undo
  (2026-10-17). Reverse it by storing them in the composition (a new optional field, which `load`
  would have to accept).
- **The Timing tab boxes owners and spans, not roles**: a weasel diagram group holds each node
  once, a voice has both an owner and a role, and voices of one role may sit under different
  owners (2026-10-13). Reverse it by boxing roles in `timingOf` and drawing owners as nodes with
  edges.
- **The desk is live** for the picked subject (2026-10-17). Reverse it by passing `deskOf`'s desk
  straight to `MixerDesk` in `DeskPanel`, skipping `litDesk`. Groups are brackets over their strips
  rather than strips of their own, with strips in the score's order (`deskOf`'s `groups`); a desk
  with more voices than fit at 24 px apart scrolls sideways (`MIN_PITCH` in `MixerDesk/layout.ts`);
  and only channels something writes get a bus, as in the flow.
- **A join or query anchor draws a dotted link** from each voice `timingOf` says it could wait on:
  close dots for `all`, wide for `any` or a query, and a query inside an `all` counts as `any`
  (2026-10-17). Change the look in `.linkAll`/`.linkAny` in `ScoreLanes.module.css`; drop them by
  removing `joinedLinks` in `score.ts`.
- **A query that also names** (`{ name, tag }`) draws as a query, not a dashed link to that name,
  so the score agrees with the Timing tab; `targetOf` in `score.ts` holds it (2026-10-17).
- **A partway clip's right edge snaps to what each whole `loop` leaves** (`stopsOf` in `clip.ts`),
  and the edit sets the fewest loops that leave that much; backward with a `seek`, the edge stops
  at the seek (2026-10-17). Reverse by having `stopsOf` answer undefined for one.
- **The read-ahead is saved in the composition** as `book.ahead`, 0 to `MAX_AHEAD` (5000 ms), while
  the book-and-drain tag stays per session on the `EventLog` (2026-10-17). Moving the tag to
  `book.tag` would save and share it too.
- **The playground keeps no clock of its own** (2026-11-21): the transport's `rate` is its speed, so
  the debug panel sees and sets it, and the score runs on mix time. This replaced a host clock the
  Player stepped a frame at a time, scaled by a speed outside blits, with a separate live "mix
  rate" beside it; the score could show the several frames rate 0 held at one mix time, which it no
  longer does.
- **`catchUp` shows in the voice panel only for an fn patch with a `step`**, as `stepMs` does,
  since blits reads it only there, and both are held alike across a blend's members, as
  `mix.blend` takes them once (2026-10-17). Reverse the second by removing them from `SHARED` in
  `src/blits/blend.ts`.
- **Score lanes draw as the site's timeline tracks** (2026-10-26): a band in the lane's hue, the
  weight blits played as an area, and the voice's most-moving channel as a line, or a color-only
  voice's colors as a gradient. The clip itself is an outline over that, as written; drop the
  played layers by not passing `tracks` to `ScoreLanes`. The weight is the most any subject takes;
  the channel is read off the picked subject alone (`coursesOf` in `src/blits/course.ts`), from the
  composition as written, so slider moves and live changes do not show. The path helpers in
  `ScoreLanes/track.ts` are copied from the site's `Timeline.tsx`, which keeps them private to the
  site. "Hide tracks" closes the lanes to scrubbing strips, remembered per viewer.
- **Read back and ahead is a section under the inspector**, not a tab, reading the full mix only
  (2026-11-04). Its slider is ms back from `now` rather than a mix time, so it keeps its place as
  play goes on. Reverse by giving `ReadBack` its own `Tab` in `App.tsx`.
- **One `over` serves a live ramp and a mute** (2026-11-04), as both take a span of host time.
  Split it in `src/app/LiveMix.tsx`.
