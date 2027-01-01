# Changelog

This package follows [semver](https://semver.org): a breaking change bumps the major version, an
addition the minor, and a fix the patch. Each release lists its changes as **Breaking**, **Added** and
**Fixed**, and the release workflow refuses a tag with no section here.

## Unreleased

### Breaking

- A packed vector with a possibly undefined member rest can only fill an optional kit field.

- Packing a custom array channel in `vec([…])` requires a definite array rest or stored width in its type.

- Span fit results are read-only so edits cannot corrupt the report restored by a seek.

- Shader callback settings expose sample inputs. Move event delivery and retained state to a separate plain patch so they also run when the shader is compiled.

- Shader callbacks see read-only scalar numbers and table lookups. Scalar samples can be rounded or zero before binding. The input type for `with` still accepts the declared literals.

- When you give `shaderPatch` explicit subject and pose types, name any tables in its fourth type argument so `at` and `with` can use them.
- **`Mix.call` requires synchronous callbacks.** Promise-returning callbacks could let cues escape their recorded call and run twice after replay. Finish async work before making the call.

- **`kit` refuses a channel with no rest for a field the pose always holds.** `kit<{ x: number }>({ x })` took a channel typed
  `Channel<number>` that had none, and `color(last())` and `ink(last())`, and a probe with no voice on the field then gave a pose
  without it: `pose.x` was `undefined` where its type said `number`. Make the field optional, or give the channel a `rest`. A channel of
  your own that has one is taken as written inline; one annotated `Channel<V>` needs `Resting<V>` instead. Types only: nothing plays
  differently.

### Added

- **`mix.waits(handle)`** says what a voice's placement waits on: for each anchored side, whose mark it follows and the host time it
  answers, join by join, and for a span's child, which one the fit laid it after and when that one lets it go. A side keeps what placed it
  once it is settled, whatever its query would pick since. Typed `Waits`, `Wait` and `Turn`.
- **`Resting<V>`**, a `Channel<V>` known to have a rest. Every stock maker with one returns it, as `sum()`, `color()`, and `vec` where
  every member has one, so `channel.rest` needs no check.

### Fixed

- An endless loop turned backward while it waits to start, by `rate` or `ramp`, plays from its start where it was read before the turn. On lanes it held its first frame, or showed nothing.

- **`mix.drop` no longer asks every motion patch in the mix.** Each drop went through all the patches the mix was playing or had
  played and the host still held, so N tweens ended and dropped in one frame cost N². It now asks the ones its subject's voices play,
  the ones filed as keeping something for that subject, and a wide patch no voice covers, which is asked no more often than it has
  subjects. A patch more than one mix has played is asked at every drop on each of them, and a drop played over in a read ahead
  still asks them all.
- Motion patches read by another patch during projection use the projected clock and the changes visible at that frame.

- Packed vector folds honor custom scalar member folds, including with axis weights.

- Uniform axis weights preserve pose ownership when a custom vector merge returns a shared buffer.

- Packed vectors recognize matching infinite numeric rests, including alongside angle and quaternion members.

- Solved spring samples reject short output buffers before writing either buffer.

- Inspecting interpolation beyond a narrow vector’s declared axes no longer crashes keyframe facing.

- Empty axis weight maps no longer take voices off lanes.

- Retargeting a packed affine spring preserves an overshot member’s form while the vector is still moving under per-axis settling.

- Empty vector members no longer disrupt landing estimates or motion space compatibility. A vector with one full-width solver can share a motion with its bare member.
- A paged motion handle can still read at an explicit time while another voice plays the same run.

- A seek or read ahead before a subject’s first meeting keeps its original target answer, including refusals.

- A taped binding drop takes effect at its recorded place, so earlier bound cues can replay and restored subjects can be dropped again.

- Switching tape branches settles parked voice promises even when the next entries have the same timestamp.

- Motion meeting removals expire when the frames that could restore them leave a paused history window.

- Wake listeners can drop a binding and cut the voice whose cue woke the mix.

- Nested probes keep both reads’ state for the same subject, and a nested pull keeps open subject slots stable.

- Voices in an arc take starting velocity from earlier siblings they replace, including velocity those siblings inherited.

- Dropping a subject keeps its motion run while another mix continues to play it.

- A finished child keeps the rate it left with when its owner seeks.

- Nested target probes after a seek no longer see parked voices from the previous chain.

- Rebuilding a waiting subject no longer delays cleanup after another subject is dropped.

- Dropping or fading a subject releases its paging key after a seek before its first meeting.

- A fade or mute that leaves a natural fade in progress preserves stateless readback.

- A failed `setting.keep` initializer rolls back the entries it initialized, preserving saved state order.

- A reentrant `keyOf` keeps the first registered key for the subject.

- A replacement on a shared motion keeps its borrowed velocity when the donor parts that subject.

- Replaying a replacement cue reuses the velocity the donor originally lent.

- A timed fade settles `played` when the last pass ends, even if the fade continues.
- A finite voice ramping from rest near its end completes when it reaches the end.

- The timed voice queue releases peak reference storage as its workload shrinks.
- Quiet children stay available when an owner’s reversal switches them back onto a clock inside their passes.

- Crossing queries honor an owner’s absolute start floor and date a held first reading at that floor.

- Natural exit marks include the return leg of a reversing voice or owner ramp and honor freezing at either edge.

- Clock inversion follows reverse rates through owners and keeps unreached fit ends out of the past.

- Arc marks forecast forward crossings through two locally backward clocks.

- Host-time lookup keeps crossings that occurred before a backward clock jump.

- Child opening dates follow an owner’s first eligible start, including when a rewound group reopens.

- Host-time lookup reports an unreachable reading behind the first clock when it starts from rest.

- A pending voice ramping from rest into reverse opens at its last pass unless explicitly positioned.
- Arc marks and blend handoffs retain their recorded times when old clocks are compacted.

- Clock trimming keeps backward crossings used to reach a staggered first frame or retire a waiting child.

- Blend selectors respect the frame’s implicit ball cutoff even when the ball moves between probes.

- Waits omit the old exit anchor once a host fade begins and report it again after a rise.

- History skips unread custom easing callbacks and uses recorded inputs if playback needs them.

- A general probe that uses a lane’s cached blend selector now counts toward the selector’s next sampling gap.

- History preserves the played weight when an input returns different values within one weight read.

- Nested probes and pulls no longer alter the enclosing weight’s recorded samples.

- History keeps ball followers as played and lets transparent inputs over a ball follow its current position.

- Paged voices retain their cue’s mute setting when the revival template has a different default.

- Timing omits showing for discarded tape cues and their children.

- Owned cues and arcs without a start use the owner’s current reading, including negative times.

- Waits omit earliest anchors on voices whose placement does not use them.

- Span documentation describes which child kinds a span accepts.

- Catch-up documents how fixed steps replay each missed frame.

- Timing documents that motion voices do not inherit an owner freeze.

- Timing describes the empty stretch returned when no pass is reached.

- Timing documents that loop overrides apply only to leaf voices.

- Timing documents when its default subject selection can return a nominal interval.
- History stores preserve older stagger bounds without keeping every change on a live span child.

- Spans fit children to authored ends, including scheduled fades and ends relative to a show cue’s placed start.

- History stores page expired versions of a repeatedly corrected live motion stretch and restore them for older reads.

- Span fits use the stagger bounds known at the time of each cue and refit pending children after a probe changes those bounds.

- Motion history keeps the poses an arc’s enter held before a fade opened it.

- Transport projections and page restores isolate probes from live poses and deliver deferred wakes after all members finish reading.

- A retired child’s handle keeps its final clock reading when an owner changes rate or seeks.

- A stateless voice that depends on unrecorded inputs reports a held seek.

- Replaying grouped placement calls preserves replacement plots and the indices originally returned by superseded calls.

- An instant span spill preserves a custom fit’s immediate jump for an already skipped child.

- Span shedding skips eligible ballast in latest-start order and avoids quadratic layout work for ordinary batches.

- An unbounded speed hint can make room for overlapping span children before the span spills.

- Staggered span children wait correctly when a custom fit pauses their predecessor.
- Clock compaction gives freeze dates priority over unrelated seeks at the clock limit.

- Rewinding within history restores an earlier stagger origin after a later seek resets it.

- Clock compaction preserves stagger timing after an owner closes on a seek and opens again.

- Projecting a recorded drop preserves the live finished voices’ subject records and index membership.

- Clock compaction preserves the original freeze time when a seek lands on the frozen end from beyond it.

- Shortening history immediately releases expired finished voices and their marks, including on parked mixes.

- A gridless next-frame query during a recorded pause finds the next retained resume.

- A host grid write starts its cells at the write time after a debugger hold.

- Replaying a transport grid checks the mixes that had already joined at that point.

- Joining after a rewind checks transport grids written inside recorded calls.

- A held member grid can survive a rejected transport hold when it agrees with the recorded grid.

- Aligned shared and member grids keep the same trace boundaries when control switches.

- Next-frame scheduling advances past a masked member grid after its baseline expires.

- Ramps retain stop values and easings provided by prototype getters.

- Implicit ramp stops round their exact positions once, including between decimal endpoints.
- Preserve the clock and ordering of motion changes restored from a history store.
- Span fits follow the order of backward exits and fade completions even when one frame crosses several.

- Anchored voices can start in the same frame that their target finishes a rest fade.

- A grid change or an interrupted sync can land an eligible voice visit inside a grid cell.

- A child retains its predicted exit when its reversing owner can still reach that edge.

- A voice frozen at one edge can finish at the other even when no frame visits the interior.

- Children of a paused owner publish fade marks only when the restored owner clock can reach them.

- Driver baselines share append-only entries with internal buffer and collection aliases.

- Registry listeners receive changes in order across releases and skip changes raised before subscription.

- The debugger reports grid write availability using the host clock, including retained future grids.

- Historical debugger samples follow the inspected grid and stop when a replay drops the mix.

- A historical debugger read leaves no projection for a later subject drop to settle.

- Driver checks compare enumerable symbol-keyed output fields on every snapshot.

- Driver diagnostics identify detached storage even beyond the output preview.

- Driver diagnostics locate the changed field even when output keys were reordered.

- Dropping a subject before the first sync removes it from the debugger’s known subjects.

- Debugger subject lists keep the same roster as the cued voice.

- Fades and retiring owners preserve the owner-clock readings that dated their exits, including same-frame seeks and subsequent changes to an anchor or rate.

- Custom marks and released arc exits keep played dates through reversals and seeks past them. Paused cues report their marks when the clock first moves forward through them.

- Reversing a completed voice preserves its coast mark while frozen or fading naturally.

- Layered cue marks use the reading of the layer that supplied the mark, including after the layer departs.

- A pending child removed by its owner at its scheduled opening has no start or in mark.

- Placement checks follow custom marks through initial seeks and layered cues, and ignore inherited properties on the marks object.

- Mixes can sleep when an undamped vector spring’s entire orbit stays within its length tolerance.

- Watching a backdated announcement during reverse playback uses the same mix time before and after history paging.

- A sibling anchored to a custom mark uses the landed clock when an owner seeks exactly to the mark.

- Beginless loops report custom marks on negative passes after turning forward.

- With zero settle, a bounded glide lands only after a wall stops it and all its axes are at rest.

- New vector motions follow changes to member lerps, including members of nested vectors.

- Copies of the same release can cue one motion patch on equivalent ink, quaternion and affine channels, including members packed into vectors.

- Seeking to a mix drop restores the sibling mixes’ placements, subject drops, cues and controls, as well as the transport’s rate and grids, from before the drop.

- Catch-up uses the clock edges and reduced-motion setting of each missed frame, for both frame and fixed-interval steps.

- Fixed-step seeks reuse saved state only when the voice and owner clocks agree over the reused ticks.

- Seeking into an unread gap restores frame catch-up events according to when the read delivered them.

- A failing speculative lane fill leaves other subjects readable and delivers the error to the subject whose row threw.

- Ahead projections keep the voice and role band state from when they were made across intervening live reads.

- Mutes skip reduction for untouched voices and owner-only rest options. Immediate owner fades resolve reduction for departure marks before changing voices.

- Shader table lookups use exact integer dimensions when deciding whether a coordinate is in bounds.

- Cyclic velocity reads report a recursive velocity error and release the read context.

- Tagged velocity reads use the live mix’s context and keep callback probes out of watched host reads.

- Wake listeners called after a probe, pull, or rest read can make their own watched host reads.

- Blend stops stay aligned with the cued voices when a stagger callback changes the caller’s member array.

- Dropping a paused mix preserves the retained arrival timestamp returned by `when`.

- Dropping the last mix during a wake uses the transport listeners registered at the start of that wake.

- A wake listener that drops its mix ends delivery to that mix’s remaining listeners.

- Nested atRest reads preserve weights reported by a preceding lane probe of the same frame.
- Pull commits timed motion changes in row order so callbacks can still read a later subject’s previous stretch.
- Roles on lanes compute angle members’ circular means without invoking their interpolators.
- A pull’s trail and watcher keep its own samples when a nested pull reuses its output memory.
- Lane reads notice changes to live channel arithmetic, including packed members and same-frame reads.
- An unwriteable pull row leaves earlier rows intact when the output columns overlap.
- An earlier stagger fork preserves answers shared with a branch filed by an abandoned call.
- Pruning tape calls preserves sleeping changes’ recorded wake times within retained history.
- Replaying a sleeping change replaces its superseded wake while saved sibling branches keep their own.
- Evicting a saved branch releases its stagger answers even if a cue handle survives.
- A paused frame’s late calls no longer hide recorded reads from later frames at the same mix time.
- Rows delivered before a pull throws publish their lane owner weights.
- Bound masks include subjects numbered by a nested finder read in the same frame.
- A mix dropped during nested replay keeps the drop position from its own transport.
- Projection can read stagger answers through deeply nested saved branches.
- History records a host read only after a probe delivers a pose or a pull delivers a row. Callback probes of other mixes leave their history phase alone.
- Lane folds release their temporary voice and subject references when the fold ends.
- Nested probes during a first lane fold see the complete pose.
- Pull releases the previous array of subjects when the next batch uses an iterator.
- Pull preserves row write order and remembered samples across cloned shared buffers.
- Role probes of dropped mixes isolate nested reads from the original mix.
- GPU springs, glides and drifts retain release precision in settle comparisons without changing their trajectories.

- GPU color blends distinguish a target inside the gamut from one that must give up chroma.

- Staggered GPU fades cross step and point edges at the same time as CPU fades, including when fade-in is held.

- Partially weighted GPU angle tweens keep the same side of the half-turn cut as CPU tweens.

- GPU angle folds treat an f32-rounded odd half-turn as on the cut for radian and other custom turns.

- GPU norms preserve near-cancelling weighted contributions and cancel equal opposite fractional powers across scales.

- Staged GPU stagger buffers are released when their voices end or leave the tape’s path, even if GPU channels are no longer read.

- A patch that keeps state during a nested read retains its own subject’s sample and state.

- Numbered history reads load paged subject records once those records leave a gridded mix’s memory.

- Small named lanes use index storage proportional to their subjects, even when mix or motion numbers are high.

- Opaque GPU color blends preserve the selected color, including dark components used by later layers.

- Nested reads during a first lane fold preserve the outer subject’s keyed pose and hysteresis state.

- Archived poses preserve class instances, opaque values, enumerable symbol keys, and cycles back to a sample root.

- Debugger archive revival preserves inherited voice options and keeps runs separate when voices reuse a motion patch.

- Debugger inspection keeps revived motion patches out of the live mix’s motion registry.

- Revive callbacks during debugger inspection cannot consume the live transport’s prepared archive.

- Archived exact-frame samples retain the signal weight read before stepping.

- Frame catch-up includes a branched landing frame when a separate sync opens its new successor.

- GPU timing preserves held fade-in progress when a staggered voice first folds late in its fade-out.

- GPU values staging reuses space at its placement limit and releases excess capacity when tables retire.

- Retargets take the most recently read pose after a grid change and ignore future poses when projecting backward.

- Fixed-step frame catch-up after a seek includes retained unread frames beyond the last recorded batch.

- Restoring paged history skips resident snapshots before decoding and keeps lazy subject restoration pending during archive installation.

- Retarget velocity treats a channel supplied only by a pull as pull data even when the same frame also had a whole probe.

- Retrying a failed sample preserves its frame gap. A voice rebuild starts a new gap at the rebuilt origin.

- A step can probe its own subject and read the state reached so far without repeating the step.

- Refitting a span preserves an explicit seek on a waiting child even if an earlier fit skipped it.

- Queues and staggered spans keep following children pending while a nested span waits on an unresolved anchor.

- A span’s budget respects an active fade and children that can return under a reversing clock. A seek past the budget dates an otherwise eligible expiry to the seek.

- A queued or staggered child sharing a paused start waits for its predecessor’s earliest mark.

- Retargeted keys frozen before a staggered start convert their incoming speed at departure.

- If a nested span’s first placed fit throws, the cue leaves the mix as it was before the call.

- Repeatedly seeking and reading a paused fixed-step voice in one frame keeps its history bounded.

- Seeking to a frozen voice restores the reduced step at the frame that delivered it.

- A reduced-motion step that throws during a fixed-step history restore is retried on the next read.

- A fresh subject first probed under reduced motion skips the elapsed fixed steps when motion resumes.
- **Paged rebuilds** preserve the original send count when a later record carries only the rebuild’s metadata.

- **Fixed-step snapshots** preserve the order of later batches and rebuilds from the same frame, including after paging.

- **Fixed-step send logs** release expired paused frames even while probes reuse a cached pose.

- **Completed layered shows** release private layer identifiers once their boundaries are beyond in-memory history, so repeated shows on a score share departure buckets.

- **Named show anchors** can filter a cue by its layers’ tags and writes and can refer to a named arc piece within the show.

- **GPU meetings** rewind across registration gaps and require a fresh fold when a parted subject is revived.

- **GPU answer history** releases unregistered object subjects once the host lets them go.

- **Layered show cues** report the last layer’s end in mix time, even while the show clock is paused.

- **Fixed-step replay** preserves a rebuild’s restored send count if paging fails during the first probe.

- **GPU folds** stop sampling the old subject list as soon as a target, stagger, or hosted callback replaces it.

- **Tween fills that throw** discard their unread bare samples so later reads can recover without stale fill times.

- **GPU meeting history** releases discarded pause frames when using bounded in-memory history.

- **Muted tweens** skip easing for unread lane and crowd samples, including color coverage.

- **Fixed-step rebuild history** expires superseded generations when their frames are discarded, including during grid pauses and repeated same-frame scrubs. Generations for paged frames stay available.

- **Paged fixed-step sends** use exact transport frame times so a grid cannot hide an earlier send count on seek.

- **Owners, arcs, and named layered cues** work on engines that support their playing patches, even without function-patch support.

- **Show handles** preserve each literal cue’s position and handle type, including arc release.

- **GPU spring reads and retargets** use the subject’s established meeting without calling targets for newly registered subjects.

- **Show cues with an inherited after freeze** refuse an explicit end that would cut off a held patch layer.

- **Failed show construction** drops the show immediately even if its owner already has a scheduled fade.

- **Show preflight checks nested cue fields** before invoking any kind, including anchor queries, fades, easings, and arc timing.

- A probe or `pull` of a mix with many voices under owners or spans no longer walks all of them for each subject.
  1,000 subjects playing one-subject clips under staggered spans take 0.35 ms a frame, from 14.6.
- A frame of many voices on array channels such as `vec` is about 3 to 6% faster, part of what 3.2.0 had lost.
- A frame of many voices weighted by a signal is about 6% faster, which is what it had lost since 3.1.1.
- Cueing many tweens or springs and drawing their first frame is about 15% faster, most of what it had lost since 3.1.1. A mix files a motion
  for later drops and seeks as its last voice leaves, not at every cue, and a voice's `setting` is lighter where its patch has no `step`.
- **A start already played keeps its date in `marks`**, and with it the voice's `in`. Both were worked out by the owner's clock as it
  runs now, so a rate write, ramp or turn on the owner moved them, or took them off the list. A seek of the owner's handle back to the
  start or before it still dates them ahead, as they play again. The marks of a voice that has left hold still too.
- An anchor following a mark a sibling has played reads it by the clock their owner ran on then. After a rate change on the owner it
  could be placed at the wrong time, or never.
- A seek of an owner past a child's `out` or `end` no longer lists it before the child's `start`.
- A time read through two owners no longer counts a clock of the inner one that was replaced in the frame the outer one was sought.
- **A bounded weight steps one frame as a subject comes back inside.** With `within` or `around`, a signal's `dt` covered the whole
  time the subject was outside, so a `slew` read only inside jumped. It is now what the same signal is given with no bound, after a
  seek too. The patch of a bounded `blend` member is handed the same.
- A read ahead no longer starts a subject from state its weight first kept in a lane's fill, where nobody had probed that subject.
- At rate 0, a signal no longer starts a subject from state it first kept in a lane's fill nobody probed that subject after. A probe of
  an earlier frame at the same mix time was taken for one.
- **A ball is taken at a frame's first read, whichever subject that is of.** With lanes off, or a voice off them, it was taken when a
  subject of its own voice was first read, so a ball moved between two probes could show in that frame, where with lanes on it showed
  in the next.
- A signal that first kept state on a lane after its handle was sought lost that state in the same frame, so a `slew` started over at
  its next read.
- `color(last())` and `ink(last())` are typed `Omissible`, as `last()` is.
- A required field typed to take `undefined` takes `last()` and `mean()`.

## 3.3.0

### Added

- **`muted` on a voice** runs it at its real weight and leaves its output out of the pose, as a blend member's `muted` did. It sends, marks,
  rests and ends as it would aloud, where a voice cued at `weight: 0` to silence it could rest at another time, or never, if its patch
  reads `setting.weight`. A blend takes `muted` in its spec too, for every member that doesn't set its own.
- `describe()` gives `muted: true` for such a voice, and `'muted'` as why it is off lanes. A muted blend member's reason was `'role'`.

- **`mix.playedSince(total)`** gives the mix time each sync played since `played` read `total`, oldest first. Each is the exact step,
  capped by `maxDt`, where a difference of two readings of `played` can be a rounding away from it. It holds the last 256 steps, and
  gives what played before them as one.

### Fixed

- **`@msb235/blits/show` imports first again.** In 3.2.0 a module that imported it before any other part of blits threw
  `Cannot access 'share' before initialization`.

- **A muted blend member no longer makes a channel less sure.** `assess` on a projection counted its doubt, though it gives the channel
  nothing.

## 3.2.0

A minor that holds breaking changes, against the rule above (2026-12-31): read **Breaking** before upgrading.

- **Cueing a plain voice is faster than in 3.1.1 again.** 100 cues at numbers take 0.34 ms against 0.40, or 0.064 against 0.086 once
  warm; before this release was cut they had slowed to 0.49 and 0.20 (`bench/runs/2026-12-31-cue-setting.txt`). A voice makes its
  `setting` on its first read, and a plain spec is no longer searched for fields a copy already has.

- **A tween with a steep Bézier easing keeps its clock's low part on the GPU.** The shader compiler regrouped the subtraction that carried
  it, so a tween from -64 to 64 read 0 where the CPU read 0.0001.

- **A child waits while its own owner waits.** Where an owner's start was the very time its own owner read as it ran back from there,
  the owner was `'pending'`, yet a child cued under it went `'live'`. It now stays `'pending'` until that owner begins.

- **A child opened by a seek of an owner that stands still, or runs back, fades in from the seek.** Its fade was dated a frame late, so
  `probe` read less than `project` did for the same frame.

- **A finder run for a projection leaves the live mix its own answer.** A read of the live mix from inside it was told no subject was
  within, though the finder had already answered for that frame.

- **`timing` counts a pass a quiet child comes back for, whichever way its clock runs.** Under history an owner stays for such a child, and
  `timing` said it never showed.

- **A subject kept but no longer read lets go of the voices that ended.** Its chain held each voice it was last read with, its patch and
  spec too, until the subject was read again or dropped. Each `sync` now takes such voices out of a share of the chains. A seek back
  with `lanes: false`, and the last voice folded on lanes, held voices the same way.

- A frozen voice can let its mix go inert as soon as its fade-in easing reaches its final plateau.

- A voice fade dated before a recovery starts without that recovery’s attenuation.

- Legacy stored owner clocks keep the dates of repeated writes, including when a write returns to an earlier rate.

- An owner opened by a seek in its cue frame fades from that opening. An owner cued on a moving clock at a repeated crossing inherits the first start.

- Repeated fades and rises during one uninterrupted hold keep a single fade-in stall.

- A fade out starts at full weight even when its easing curve ends below one.

- An owner keeps a looping child through a scheduled turn that takes it back across its start.
- Packed color and ink motions preserve ordered layers at rest and at authored endpoints.

- Historical reads preserve a role’s band across changes in which member leads it.

- Retargeting an affine inside a moving vector retains its overshot form until the vector settles.

- Nested channel folds and interpolation no longer overwrite the lane values of the outer role.

- Retargeted keys keep packed replacement axes discrete while neighboring numeric axes bend.

- Packed custom array folds get a fresh accumulator for each call even without a copier.

- Packed vectors reject widthless array means and conditional array replacements that would drop axes.

- Weighted headings stay consistent across cue order and whole-turn offsets when a member is opposite the mean.

- Affine motions from a collapsed axis preserve the opening direction without inventing rotation.
- Replayed fades and motion changes stay asleep until their recorded wake, even at a paused time or within one grid cell.

- Adding a mix on a shared transport to a ticker throws immediately and directs the caller to add its transport.

- Removing a sleeping mix releases its wake subscription even if the ticker clock throws.

- A rejected ticker frame request leaves existing grid waits intact and acquires no extra registration or hold.

- Closing a ticker unsubscribes each mix once even when teardown calls a returned remove.

- A wake already dispatched by a removed mix cannot restart its ticker.

- Ticker after callbacks see a final sync even if the mix was removed during that frame.

- A ticker stops polling a mix if its inert getter removes it or closes the ticker.

- A capped ticker syncs immediately when its clock goes behind its last sync and skips early frames while the clock advances.

- A ticker with only an injected animation frame source reports its latest frame timestamp, or NaN before its first frame.

- A fling ends when its primary button lifts even if another button stays down, or if a detached target missed the release.

- A fling torn down while recovering a missed release no longer starts a new press.

- A primary touch no longer takes over a pending mouse fling, and other pointer types likewise wait for the current press.

- A fling caught beyond an edge holds its latest inward position on reversal, including after a bounds change.

- A fling leaves a subject forgotten when a wake listener drops it during a press or release.

- Nested flings keep the first drag through release even without browser pointer capture, and detached targets can be collected.
- Archived pose snapshots preserve callable and class-instance channel values during the same transport session.

- A failed forward seek restores the placements and positions it tentatively dropped or reused.

- Paused placement and leaving history still serves time seeks that land on the frame just before the retention boundary.

- Repacking nested keeps after an owner is collected preserves the next owner’s saved value.

- Restoring a batch of departed subjects checks for duplicate leavings without scanning the batch for each row.

- Paused history lets go of unprobed subject fades once no retained frame can restore them.

- A queued numbered seek keeps its frame when a store pages it out and it is prepared before the seek runs.

- A replacement plot preserves a replayable placement’s reserved index beyond the new list.

- A voice released from history during a pause no longer stays alive in the leaving monitor.

- A new next-mark cue on a gridded mix can still find its beat after a history store archives it.

- An archive callback can read resident history. A nested read that needs the archive throws and leaves the preparation available.

- History stores own a copy of shared-memory values when packing and restoring records.

- Seeking to the current frame preserves the remaining pause of a replayed rebase.

- Numbered reads past memory require a numbered preparation so paused frames restore the right checkpoint.

- `book` skips the hits that a cue's `seek`, or its owner's, puts behind the voice. One cued ahead was booked before the voice started,
  and one starting at once got them all late together. A voice whose start has gone by still takes what it missed late.

- `book` no longer hands over a hit twice where it falls at the start of a voice cued with a `seek`.
- Debugger page inspection keeps the resident motion run when an archived voice used the same patch.

- Numbered projections retain the scoped host fields and assessment that stood when the projection was made.

- Dropping a subject preserves its projected pose on other mixes whose weights read its position.

- Read-ahead waits for a sibling mix’s recorded pre-read calls before sampling its frame.

- Read-ahead samples known stops for custom samplers and for channels that carry band state.

- Read-ahead starts off-grid cues on the first grid sample that reaches their start.

- Timing previews retry owed span fits, and read-ahead visits starts placed by new announcements.

- A resting fade leaves channels exact for subjects that have already rested.

- Discarded projections release their registry entries during subsequent previews on the same frame.

- Callbacks run by timing and read-ahead previews cannot change the live mixes through handles.

- Historical reads use the recorded owner clock after the owner and child have retired.

- Timing can preview pinned starts when catch-up uses recorded frames.

- Historical assessment accounts for changing references shared across declared host fields.

- Drop settlement preserves the pose and assessment from one projected sample.

- A subject drop completes when a projection callback creates another projection.

- History-free reads back refuse spatial weights and bounds whose earlier geometry cannot be recovered.

- Read-ahead wakes newly cued voices even within a paced grid cell.
- A dropped motion run remains rewindable for its own history window after its voice expires.

- Departed children retain fixed fade and end marks and absolute start floors when their owner’s clock changes.

- Rewinding a replacing cue recovers the previous voice’s unread borrowed velocity on a reused patch.

- Retrying a failed stretch page no longer duplicates stretches in the stored record.

- Held mixes continue to release dead groups of named subjects after their voices expire.

- Paused and gridded mixes retain gone voices while their live frames remain reachable.

- Projections inside a history store’s page callback see each gone voice once.

- Rewinding a subject drop restores a motion’s first pose even when only the GPU had prepared it.

- A history projection reports a missing paged voice if it was still playing when the requested frame was read.

- Loading an older voice preserves the motion runs still held by a newer retired voice.

- Paged voices preserve cue-time stagger answers for named subjects.

- Voices restored from immutable history stores can change rate and update their controls.

- With a history store, playing on from a seek past memory gives each `stagger` answer the first run got. It asked
  again at the next drop or late meeting, so a stagger that answers differently each time played on differently.
- Let a watcher request a subject’s pose and voice weights as part of the watched visit.
- Patch checks compare, snapshot and detect sharing through the viewed byte ranges of pooled buffers.

- Flat roles preserve the outer values and taken weights when a channel callback folds another subject.

- Patch checks recognize corresponding nested keep owners in fresh records.

- Patch checks compare stable packed shapes, aliases and Map entries through clone and unpack.

- Patch checks compare both clones and check packed data against the specific record copied, including before the first step.

- Patch checks detect own-key reordering when checking for mutation.

- Direct replacement color merges enforce the four-number incoming color contract.

- Patch checks infer channels declared by a copied wave.

- Patch checks play warmup reads and watch state hooks on keys and motion patches, while preserving the receiver of patch accessors.

- Packed roles honor custom vector interpolation and folding at equal axis weights. Zero-weight axes no longer change how the other writers blend.

- An easing that reads another packed tween preserves the outer tween’s sample and velocity.

- Packed roles preserve intermediate samples from custom interpolation callbacks that reuse an array.

- Packed spring landing estimates account for straight and quaternion motion together.

- Affine drifts use translation, rotation, shear and scale rates to decide whether to stop at release.

- Packed springs keep each axis moving until the whole value meets its settling tolerance.

- Custom array channels without a rest can declare their stored width so packed arithmetic receives arrays.
- A subject holding its final frame during a stagger or fade keeps its elapsed time and stepping state at the end of its pass.

- The playback completion reference covers reverse stagger, owners, spans, and arcs.

- The velocity and replacement references explain when a starting voice contributes to a handoff.

- The freeze and handle state references explain how a clock can reopen a completed pass.

- The remap reference distinguishes clamped phase from unclamped source elapsed time.

- The voice start reference explains the clock and default for an owned voice.

- Cueing into a long queue whose placements follow other voices no longer takes time that doubles with each voice.

- A cue no other placement follows skips most of the check for a placement that waits on itself.

- A voice whose owner turns back short of its out goes out where its owner's clock runs back past its start, as `timing` says.

- After a seek back, a CPU read of a subject the GPU had already answered for takes that answer, not a later meeting’s.

- Diving easings preserve incoming speed when the value lerp clamps negative progress.
- Fitting GPU stand-ins can fold channels even when the requested layout exceeds binding limits.

- Seeking leaves the first stagger lookup for new GPU subjects to their first fold.

- Zero-duration staggered shaders can fold when they read the pass index.

- Only completed GPU folds publish fallback warnings.

- Dropping a subject twice in one frame restores the right clock when seeking.

- Seeking through paged history preserves GPU meetings before a same-frame refold.

- Reusing an output buffer for ordinary channels no longer produces spurious GPU stack warnings.

- A failed GPU refold cannot supply the next frame’s readback.

- Abandoned GPU folds release motion starts for subjects removed by their callbacks.

- GPU callbacks that replace their registration can rebuild even if the abandoned fold throws.

- Retargets carry incoming speed through delayed ramps and equivalent angle and quaternion keys.

- Function easings distinguish real holds from rounded stationary points and slow nearby releases.

- Owner clocks report a hold while their remap is clamped to the window.

- Facing ignores jumps on replacement axes of vector channels.

- Repeated boundary stops preserve whole-path easing extrapolation.

- Long sampled paths can be retargeted without hitting argument-count limits.

- Nullable position lerps preserve facing through hidden intervals.

- Custom facing lerps keep their arrival or departure heading at holds, stationary points, and reversals.

- Facing uses the phases and easing of the path actually traveled, including instantaneous jumps and incompatible retarget bases.

- Backward remap velocity uses the source phase on the side it enters at a jump.

- Linear easing landings reflect holds at the goal within the tween’s duration.

- Facing samples preserve the position returned by lerps that reuse their result.

- Remap stretch times round onto the reached side of a reversal.

- Keys facing uses the angle unit of the playing mix.

- Facing keeps the endpoint heading when an easing goes beyond its segment.

- Path-paced facing takes the final tangent when easing starts at the end.
- A mark set by a cue or fade during rewind cannot borrow a date from before that cue or fade.

- Announcements keep their host timestamps and debugger positions through a reversing mix clock and its return to forward playback.

- A plain owner’s marks keep its natural departure when a fade is scheduled after its last child ends.

- Custom marks follow the first forward crossing when a cue starts paused and then runs backward.

- A reduced-motion change after an arc departs leaves its earlier handoff marks in place.

- A fade at a paused arc’s mix time uses the reduced-motion preference sampled there.

- An immediate arc enter can replace before the first sync. Skipped parts leave donors playing, and an open arc refuses a delayed exit replacement.

- A cue canceled before opening has no start mark for listings or anchors, even when its fade ends exactly at the opening.

- Releasing a reversing arc ends it at release if it has no exit. With an exit, its start mark waits for a forward crossing.

- An arc leaves at its natural end when a fade is scheduled to begin at the same time.

- Open arcs without blends keep no reduced-motion switch history. Blended arcs append switches without copying their history.

- An arc exit canceled before release lists its fade and end marks.

- Arc fades list an active-only opening they carry and keep a surviving exit visible through a backdated fade.

- A named layered cue lists its layers’ custom marks at the same times its anchors use.

- An arc with no active part holds its enter’s boundary pose when an initial seek delays the enter.

- Arc changes release stale mark index entries even if marks are never queried again.

- Timing reports pass lengths for clocks held under eased remaps and for voices that departed on a remap’s straight extension.

- Pending voice timing uses the mix rate and ramp at the opening it will reach.

- Timing uses consistent host dates for stretches across a reversing mix clock.
- Shared motions keep stretches needed by an unseen subject on another staggered voice.

- Stagger journals release completed stays from evicted paused frames.

- Read-ahead revives a subject at the call, preserves shared runs and drops wakes from released runs.

- Stagger replay and projection keep answers that belong to later departures, even at a held clock time.

- Read-ahead keeps a revived motion’s sleeping write pending until its recorded wake.

- Seeking restores dropped runs on retired motion patches, and projecting those drops refuses held runs.

- Weak subject indexes release peak-sized storage once iteration resumes after large drops.

- Coarse sample grids no longer expire stagger answers before their frames leave history.

- Dropping a motion subject releases its queued sleeping writes when there is no history.

- Retiring a shared motion voice no longer keeps dropped subject IDs indexed.

- Repeated retargets in one open frame queue one invalidation per subject record.

- Retired voices release their unspent stagger reservations without history.

- Nested stagger reads and the first meeting agree on the first answer kept.

- Replayed and projected wakes preserve the stagger still owed by an unstarted retarget.

- A failed seek no longer turns a trace-only stagger reservation into a lasting answer.

- Untimed motion writes for unlisted subjects no longer call the named cue’s stagger.

- Cues, blends and arc parts reject patches requiring an incompatible host, including when the mix
  host type is unknown. Unrestricted patches also reject callbacks that need narrower subjects.

- Spring, glide and tween controls accept widened readings from motions authored with literal endpoints.

- Trace accepts mixed and unknown channels, reporting NaN at nonnumeric readings.

- Watched DataView snapshots are typed as DataView.

- Watched Error snapshots expose the native Error fields in their type.

- Patch duration documentation describes pass numbers on ordinary loops.

- Channel documentation clarifies which fold rests require a custom copy.

- Trace grid documentation covers exact single-time windows.

- History stores are told to use the transport archive key for marks announced through a mix.

- History retention documentation accounts for batched expiry of paused frames.

- Debugger playback documentation covers replay from a recorded pause.

- Watching documents that seeking to the current frame number leaves its reads pending.

- Transport wake documentation covers debugger hold rate changes between syncs.

- Numbered transport projections document their history requirement.

- Transport preparation documents when a later load replaces the pending page.

- The transport seek options describe the jump when a ramp stops short of the target.
- Equal-time motion writes and wakes follow event order across independent mixes.

- Nested motion reads see the releases before the callback’s change, even with later edits already committed.

- A mix’s history preserves subject releases recorded on an independent clock.

- Retried motion releases use the callback answers from the attempt that commits.

- Setting a packed ordered color preserves its inherited spring velocity.

- Projected sleeping edits keep the unread subject’s stagger offset until wake.

- Solved damped springs find their first settling window even after many swings.

- Clarified when solved and cued springs land between sampled frames.

- Solved coasts land at the first representable time that satisfies their settling threshold.
- Arc fades skip empty parts even at their nominal handoff, so a zero-duration exit cannot cut the fade short.

- Projection assessment reports channels driven by unrecorded spatial weights as held.

- Motion controls accept the widened values returned by read, even when the authored endpoints are literals. The shared input type is exported as `MotionInput`.

- Clarify when a released arc without an exit leaves during forward or reverse playback.

- Clarify that either kind of explicit arc hold loops active voices by default.

- Document the history requirement for reversing into retired arc parts.

- Correct the patch duration documentation for ordinary loop pass numbers.

- Clarify when a custom fold requires a copy function.

- Clarify around easing at the center and when the signal supplies an implicit bound.

- Document reserved placement indices and spare plot rows for history.

- Document that closing a GPU mix permanently ends GPU output.

- Clarify that current-time projections see immediate changes such as gain.

- Clarify how gain affects mean channels when their patches read the scaled weight.

- Clarify that unlisted mixes inherit their transport’s history.
- Children report stillness where their owner remap holds them at a window edge.

- Function remaps recognize resting cosine starts and report no motion along holds near slow releases.

- Backward remap velocity uses the source on the leaving side of a function jump.

- Remap stretches report reversal times at which the playhead has crossed the jump.

- Linear tweens land on the final hold within the pass, including holds that extend beyond its end.

- Keyed channels remain independent when a custom lerp reuses an array, object, or view.

- Custom channel lerp methods keep their receiver for keyframes, retargets, headings, and vector folds.

- Paced straight spans honor channel lerps. Handles accept single-stop straight retargets and reject channels that clamp extrapolation.

- Repeated endpoints preserve paced overshoot and its heading.

- Keyframes snapshot mutable built-ins nested inside authored arrays and records.

- Standalone keyframes and headings can use prototype-named tracks omitted from a partial patch kit.

- Copied keyframe patches reject orphan handles even when the handle property is hidden.

- Function patches keep their declared host reads when the options array is reused.

- Hit booking follows the voice’s clock across reversals and starts a new playback watermark after a voice seek.

- Booking rechecks queued items after callbacks edit the timeline and takes them in updated timestamp order.

- Playback time excludes replayed jumps and time before a mix’s recorded join.

- A hit retimed by an earlier take’s voice seek is booked once for its new crossing.

- A forward drive credits playback once when a deferred paging error is thrown.

- A held drive replays due calls at its current mix time even when the recorded pace was running.

- Queued marks and hits survive a voice seek when their due crossing still stands.

- Hit booking uses the drive’s clock to find and date future hits.

- Driven syncs place due host-time starts at the current landing, including on handoff and after a seek listener seeks again.

- Shortening parked history immediately releases expired announcements and member history.

- Host-time cues created under a drive use the drive’s host clock.

- Late bookings can be canceled until the outside clock passes the time given to the take.

- Dropped mixes finish canceling outstanding bookings when a cancellation callback seeks.

- Paused transports release tape entries as their oldest seekable frames expire.

- Forward drive syncs in jump-seek mode no longer record a public seek.

- Booking callbacks cannot reenter sync on the same transport.
- Controls written during a move are compacted and paged when the move finishes.

- A historical first probe applies tied motion changes in the same wake order as a live probe.

- Numbered preparation includes scoped host reads that share a checkpoint time.

- Historical motion reads release retained stretches from the trajectory that survives the frame cut.

- Keep a probe checkpoint even when the store cannot archive an older one.

- Historical projections preserve state initialized by patches without a step callback.

- Historical reads follow frame order when a grid change moves sampling backward.

- Host history distinguishes fixed and length-tracking views over resizable buffers.

- Driver checks compare plain output fields without running serializers and accept detached buffers and views.

- Store-backed history releases old announcements once unlimited-late bookers have scanned them.

- Keep scoped host reads while their frame can still seed a projection in memory.

- Clarify how history copies patch state and values held by `setting.keep`.

- A mix-wide touch supersedes unread scoped host touches made earlier in its frame.
- GPU folds honor CPU subject meetings made inside target, weight, and field callbacks before submission.

- GPU tweens preserve sub-f32 clock progress within linear ramps and Bézier easing.

- Twin checks account for staggered GPU clock rounding before confirming a mismatch.

- Refolding in the same frame preserves earlier GPU meetings in paged history.

- GPU target answers rewind across first folds, subject registration changes, and CPU meetings.

- The first GPU fold refreshes target answers that were asked in an earlier compilation frame.

- Twin checks keep sampling when channel bounds or an extremum hide a runner value.

- Delayed GPU keys check eased interpolation in the voice clock, including Béziers and extrapolated ramps.

- GPU easing eligibility checks reachable ramps and held angles, including extrapolation beside a jump.

- GPU clocks preserve the fresh subject life after repeated drops in one frame.

- Seeking restores GPU clocks without calling stagger or target for newly registered subjects.

- Twin checks use the exact subject weight to identify full-weight evidence.

- GPU twin diagnostics defer sampling when all readback slots are in use.

- GPU folds retry with the current subject registration when an abandoned fold throws.

- GPU angle eligibility respects the channel shape of each mix when reusing keys patches.

- Zero-duration staggered GPU shaders can read pass zero.

- Square and saw waves preserve their initial side of a jump when the GPU snaps a phase.

- GPU eligibility checks key segments where steep ramps cross zero.
- Object merges can reuse scratch results without overwriting the values of other pose fields.

- Custom bounded channels can keep metadata when clamping frozen arrays.

- Mutating channels must copy nested mutable rest data so later probes start at the declared rest.

- Pose makers and reused output arrays honor channel copy and fold callbacks installed after mix construction.

- Paused handle scrubs release fixed-step generations once the corresponding frames expire.

- Rest comparisons recognize copied regular expressions, errors, and boxed primitives.

- A failed channel copy preserves its error and releases borrowed values from writable sealed outputs.

- Already-qualified scalar roles use the current channel interpolation.

- Reused poses shadow read-only inherited fields and omit absent inherited channels from spreads.

- Paged fixed-step history keeps rebuilds recorded after a snapshot in the same frame.

- A failed step preserves the history checkpoint due after any ticks already completed.

- A max channel with a finite negative lower bound now selects negative contributions correctly and idles at that lower bound.

- Spread copies of array channels keep their declared width when pulling columns.

- Cue compatibility catches altered stock rests and rest comparisons, including vector members.

- Bounds preserve text and other nonnumeric elements of mixed arrays.

- Means preserve each writer’s value and honor custom copies for each new accumulator.

- Watched mixes report whether their transport clock can be held.
- An input that forwards an around signal carries its spatial bound and ball.
- A solo share presents the mix clock and blend selector fields even when its voice runs on a different clock.

- Shared peak graphs reuse node values within a read, avoiding exponential evaluation.

- Long-lived inputs release collected sleeper subscriptions even when their subscriber count stays flat.

- A subject already read on CPU retains its GPU landing estimate before the first dispatch.

- A landsIn read calls an unread staggered tween’s duration once.

- A landed child keeps the mix awake when its owner can rewind into the child’s ramp.

- A motion voice with a stopped clock can let its mix sleep before reaching the target.

- Seeking a voice before a committed retarget keeps its mix awake to play the later stretch.

- Development cutoff diagnostics read at most four subjects per sample.

- A subject that leaves a bound at zero provisional weight must cross the on threshold again on reentry.

- Probing from a finder leaves steps, replacement bands, and recorded weights for the resolved read.

- Role and time projections inside a finder see unresolved membership without invoking it again.

- Callbacks into a live mix on another transport resume live routing until the role read continues.

- Reading an unprobed subject through a handle leaves a settled mix at rest.

- A blend selector and its member patches keep independent state when they reuse an owner, including in isolated reads.

- Blend followers can settle after an interrupted selector read.

- Reusing a dependency array leaves existing inputs subscribed to their original sources.

- Derived inputs can let the mix rest once they report and their dependencies settle.
- GPU queries from callbacks inside the same side’s fold return null.

- Projection callbacks can query live GPU mixes without changing their fold eligibility.

- Compiled stand-ins reconsider hosted shaders when the subject registration changes.

- Packed ordered color motions preserve the launch tangent near full opacity.

- Identical additive keys preserve exact linear channels through interpolation.

- Document when CSS colors for additive layers carry partial alpha.

- CSS raises the effective alpha of bright additive layers to fit their weighted intensity into sRGB.

- Ordered roles honor lerp edits after capture and collapse custom interpolation results to one layer.

- Free and ordered blend folds accept raw colors and foreign folded poses as accumulators.

- Packed ordered color tweens with nonpositive coverage contribute nothing while their reads retain the signed sample.

- Hue and affine tweens retain their incoming velocity when read backward at the exact target.

- Negative coverage, including signed black, no longer looks like a folded layer when its coverage coincides with a blend tag.

- Blend keys no longer take residual color from transparent folded stops.

- Ink interpolation preserves the length of blended hue vectors as it leaves folded stops.

- Customized min, norm, screen, and darken channels no longer match patches written for separate stock channels.

- Replacement color and ink keys preserve folded layers at their stops and travel from the color they show.
- Keep shared and cyclic references exact in driver baselines and reuse growing Map and Set log prefixes.

- Show native output values, collection entries and shared-reference differences in driver check diagnostics.

- Check driver size against each run’s own limit, including shared, paused and ordinary-history playback.

- Compare driver branch output against an equivalent fork when the scene has other future calls.

- Apply the watcher echo limit to frames a callback starts on other mixes and transports.

- Keep a dropped mix’s watched visit closed while sibling mixes continue syncing.

- Restore recorded forward playback when driver checks end their initial run in reverse.

- Keep the driver checker’s replay line in step with explicit backward seeks as well as reversals.

- Defer watcher-created sibling frames until after the outer transport move, even when a watcher syncs repeatedly.

- Deliver sibling reads created by opening-flush watchers after the outer transport move.

- Play held steps through forward drives and recorded rebase gaps, preserving normal playback accounting.

- Guard channel callbacks against changing a mix during initial watched inspection or trace sampling.

- Preserve sharing through error causes in driver output snapshots that contain callables.

- Check rolling driver logs for extra output on the first sync after a rebase.

- Wake transport schedulers and mix tickers when a debugger hold changes or releases their clock.

- Use host deadlines for callbacks that run while a debugger hold is being released.

- Stop the driver pause comparison when the scene resumes its clock.

- Preserve history-free projections across a debugger step.
- Accept starts resolved by independent outs and refuse impossible placements through owner openings, span floors, coast marks, and fade-in bounds.

- Keep next anchors on usable marks across coarse syncs, rate changes, voice departures, and paging of open fade-out edges.

- Land numeric placement edges at their host timestamps while a reverse drive holds the mix clock still.

- Refuse member grids that conflict with a transport grid preserved ahead of a rewound clock.

- Apply debugger grid edits immediately while preserving pending host grids and checking taped writes against replayable settings.

- Reconcile held grid conflicts when live playback or a projection runs out of recorded calls.

- Order anchor joins in mix time while an owner is stopped or reversing, and keep the dates of backdated outs and marks on stationary owner clocks.

- Release superseded grid writes once the paused frames that used them expire.

- Preserve voice options supplied by prototype getters when capturing a cue spec.

- Date an owned start no earlier than the anchor floors of its owners.

- Skip masked grid writes when scheduling the next sample or tracing grid boundaries.

- Measure a show cue’s length from its selected start, even while the cue is pending.

- Project historical frames with the grid settings in force in those frames, including during a pause.

- Keep a pending child’s anchored end open while its owner’s clock cannot reach its start.

- `catchUp: 'frames'` no longer steps a subject at a recorded call or jump the tape plays again partway through a sync, a frame no
  read could see. A clock sought ahead, back, and run on split the step there in two.
- Refuse placement cycles that only a past, ineligible `next` mark would appear to break.

- Keep quiet children for clocked returns, including returns through remap plateaus and scheduled reversals, and release owners when a clock write cancels the return.

- Preserve the clock that dates a child’s closing edge or the actual arrival before a keep-state seek when compacting old clocks.

- Restore owner child counts and coast marks as they stood in a historical frame.

- Start a pending child’s fade at its first eligible opening after the cue, even after an owner reverses.

- Retire waiting children when their reversing owner reaches its own opening, including under offset and plateau remaps.

- Keep a reversing owner alive for a child whose anchored start can still arrive before the owner closes.

- Preserve absolute anchor times on stationary owner clocks for outs, ends, sibling starts, remembered join members, and span floors.

- Retain announcements that a pending span child can still select through an `earliest` query when paging history.

- Wait for every real layer before resolving a named layered show’s `played` promise in reverse.

- Keep the mark selected by a pending `next` anchor when an offset delays its start past that mark.

- Let score-qualified anchors follow a sibling’s start before their owner opens.

- Capture anchor queries at cue time so edits to a reused query no longer change existing cues.

- Use the latest lower bound for an `all` nested inside `any`, including while the mix is paused.

- Forward wrapper touches to declared host inputs starting with their first change report.

- Visit shared signal dependencies once per change, wake, or rest check.

- Publish every input change in a batch before waking mixes, and skip wake subscriptions removed by listeners.

- Give each `input(read)` or `input(read, of)` its own signal so reusing a callback preserves earlier inputs. Use the returned signal for input metadata and notifications.

- Start projected signal followers at the frame that wakes their mix.

- Let peak signals return the largest input when all readings are negative.

- Keep mixes awake when overlapping clock ramps can move a resting voice again.

- Keep motion mixes awake until spring settlement lasts through later samples.

- Count registered GPU subjects in motion landing queries before their first dispatch.

- Keep finite arcs awake through retirement after their active motion has landed.

- Keep a mix awake through a rise and through the remaining fade-in after a stall.

- Keep rest stamps tied to poses delivered by host reads, including when callbacks probe another mix.

- Keep pending changes and landed subjects distinct when estimating a voice's landing time.
- Keep replacement plots in force when seeking or projecting past drops they superseded.

- Keep parked positions visible to retained frames from before a pause while reclaiming indices whose placements are no longer visible.

- Keep skipped placement indices available when replay or projection restores a higher recorded index first.

- Match grouped placement subjects using the same key equality as the subject store.

- Restore held grids, jump stamps, and prior mix drops after an unsuccessful forward seek.

- Keep the current history frame when reduced-motion lookup or a store cut rejects a rewind.

- Finish the seek and settle voice promises before reporting a deferred paging error, and protect patch packing from mutations during the seek.

- Carry projected subject state through intermediate stages until the next recorded deletion.

- Keep seek notifications and reverse playback anchored to the latest landing when a booking cancellation seeks again, and notify remaining mixes when one is dropped.

- Leave waiting children pending when a seek stays inside the current grid cell.

- Keep owner leaps for the full lifetime of their history frames on gridded mixes.

- Keep the index and position of a placement reserved for its original tape branch when another branch places the same subject.

- Preserve small GPU norm contributions when stronger ones cancel, for numeric channels and vector axes.

- Compare nearby GPU colors directly for `darkerColor` and `lighterColor` so rounded lightness can no longer hide the difference between them.

- Preserve which side of a half turn interpolated GPU angle keys occupy at partial weight.

- Keep GPU angle roles on the CPU when their current weights can move a held blend across the half-turn cut, including weights still fading in by subject.

- Keep held ink roles on the CPU when GPU rounding can change which colors borrow hue near the gray cutoff.

- Give each shader patch only its declared subject fields and refuse undeclared direct reads at construction. Copied subjects and outputs keep valid names beginning with `blits_`.

- Check development GPU twins for each bound shader patch and release shared checks as contributors are collected.

- Keep steep linear easings on the CPU when rounding progress would change their output.

- Clarify that the WGSL compositing helper traverses exactly the used layers of an ordered color pose.
- Keep a mix awake while a held subject last read by a follower is still easing.

- Measure blend selector dt from the last probe, skipping speculative lane fills.

- Preserve coverage when an additive layer with headroom fades or is reused in another blend mode.

- Keep shared blend selector state in dry reads and current-time projections after a member rebuilds.

- Count a follower wake once across live and projected reads.

- Include subjects at the rounded radius of a hard-edged ball in spatial weights and bounds.

- Avoid rerunning spatial selectors when a ball coordinate changes only the sign of zero.

- Keep bounded numeric-weight samplers from reading another subject’s position for the unit subject.

- Keep a live handle read inside a historical projection on live spatial inputs.

- Keep one layer per ordered color role when its channel uses custom interpolation.

- Allow spread copies of ordered color rules to keep their layer capacity.

- Keep an opaque white screen exactly white for subsequent threshold blends on CPU and GPU.

- Keep the explicit slew or lag starting value on repeated finite reads at the starting timestamp.

- Prevent NaN from the public slew step under reduced motion with an infinite rate.

- Document how many layer slots a voice writing an already folded ordered color pose uses.

- Document how the strength of a quiet contribution affects rounding in norm.

- Explain how to set the ceiling of a minimum channel for radii and speed limits.

- Document that a live hold can step by zero before the first sync.

- Document that a held step can advance several engine frames within one watched visit.

- Document that watched snapshots of shared buffers and their views still share bytes with the host.

- Document that watch delivery closes a frame before a move, even if the move throws.

- A watched snapshot types dates, regular expressions, and both buffer kinds as their native base types, with their native methods.

- A watched snapshot types nullable and mixed callback fields as possibly absent because a prototype method can be dropped.

- Pass the requested frame to history stores so a numbered seek can retrieve snapshots superseded at the same mix time.

- Record each watched probe and pull’s sample time when a grid changes in the same visit.

- Mark sampled time and hold grid controls optional in the shared debugger protocol so older entries can be checked before use.

- Registry history defaults reject stores because independent clocks can overwrite or cut one another’s archives.

- Distinguish transport joins in different frames with the same host timestamp after a seek.

- Show an around cue’s ball in watched voice metadata before a mix has spatial indices.

- Report a dropped mix as free when a debugger holds its former transport.

- Clarify that projections can hydrate live history and extend its horizon.

- Document the transport history required by frame-based catch-up.

- Document the reserved voice field on paged subject touches so history stores preserve it.

### Breaking

- Cues reject patches whose callbacks need a narrower subject or an incompatible host, including a patch that needs a typed host on a mix whose host is unknown. Such patches could throw when a callback read a missing field.

- `touch` rejects an optional subject unless undefined is a subject of the mix. Passing a missing lookup result could silently leave cached poses stale.

- `pull` rejects reused buffers with nullable columns and channels whose pose variants disagree on scalar or vector layout or fixed vector width. These previously passed type checking and could throw during playback.

- A nullable keyframe channel’s `lerpBy` callback receives and may return null.
- `pull` rejects columns when every channel is excluded, including all-nullable poses, and rejects channels that can hold both a scalar and a vector.

- `vec([...])` rejects widthless array replacements, which were laid out as a single number. Use `vec(n, last<number>())` as the member.

- Nonnumeric means require a `lerp` callback. The numeric fallback produced invalid values for objects and strings.
- A kit or patch kit requires optional fields for means and vectors of omissible channels. A pose can omit these fields when no voice writes them.

- **`checkDriver` takes a `limit` beside a run's `size`, and reports a `size` without one.** It judged whether what a driver keeps
  grows from three readings. A bounded log that was still filling was reported as a leak, and a leak that wrote every few seconds
  passed. Give the most the driver may keep, from `opts.history.ms` where history bounds it, and it is held to that on every frame.
- **`color(last())` refuses a contribution of any length but four numbers.** A folded five-number `ink()` pose, or an ordered blend's stack, showed
  its color off lanes and was cut to its first four numbers on them, which drew the ink pose transparent. `ink(last())` already refused
  the ink pose, and now refuses the stack too. A folded `multiply()` layer has four numbers and still goes in.

- **`Columns` leaves out a channel that can be null.** `pull` took a column for a channel typed `number | null`, then threw at the first
  subject whose pose held null. NaN in a column means a subject has no value, and null is a value. A channel typed only `undefined`
  is left out too. Read such a channel by `probe`.

- **`describe` gives a blend's members a `blend` number, and no `role`.** Each read as playing a role such as `blend:3`, which no
  probe could read, and a voice cued in a role of that name read as one more member of the blend. `OutlineVoice.blend` is the same
  number for every member of one blend and different for any other, so group a blend's members by it.

- **A `remap` with `length: 0` over a window that moves throws.** A length of 0 has no end, so the voice held the window's first time
  forever and never reached its last. Give it a length above 0. A window of one time still takes 0, given or by default.

### Changed

- **A `history.ms` below 0 or NaN throws.** It made a history that let go of everything, or of nothing.

- **`KeyFace.channel` takes only a channel that can hold any number, and `along` only one that holds an array of numbers.** A
  face pointed at a string channel compiled, and put a number in it.

- **A `keys` patch's stops are typed read-only at every depth.** A matrix's rows and a plain object's fields could be edited
  through `patch.keys`, and a copy of the patch then played the edit where the patch did not. Stops you write may still be
  editable. The new `KeyValue` type is a stop's value.

- **`KeysOptions.lerpBy` and `Patch.lerpBy` must return a value of the channel they are asked about.** One that gave a number's channel
  a string compiled, and the string reached the pose. A lerp's `a` and `b` have the channel's type too, where they were
  `never`. Where channels differ in type, give a table of the new `KeyLerps` type: `lerpBy: (channel) => lerps[channel]`.

- **`keys` refuses a `delayBy` for the channel `face` writes that differs from the delay of the track it follows.** The angle
  turned with that track whatever the delay said.

- **`keys` refuses `handles` on a channel whose stops are not all arrays of numbers of one length.** The odd stop made the whole
  track play straight, and dropped the handles its other stops were given.

- **A `fling` captures the pointer once it has moved 4 px along its axis, not on the press.** A link or button inside the target never
  got its click. The press still stops the subject, and a press that ends sooner lets go at rest. Of nested flings, the first to
  start its drag keeps the pointer; the outer one always took it. `PointerLike` takes an optional `buttons`, by which
  a move with none held ends a press whose release was missed.

- **A subject a `fling` catches past an edge follows the drag exactly on the way in, and stays put on the way out.** One caught just
  short of `give` barely moved, while one just past it followed the pointer.

### Added

- **`historyMs` on a mix or transport reads and sets how much history stays in memory.** The length was fixed when the mix was made, so
  a host whose run grew longer lost its start. A longer length keeps what is still held; what was already let go does not come
  back. `transport.history.ms` reads the length in force.

- **`catchUp: 'frames'` steps a subject once for each frame it went unread in.** A patch stepped by the frame's gap took a subject read
  late in one leap, and showed another state than one read all along. With `'frames'` it takes each frame's own gap, `timestamp`,
  `elapsed`, and `pass`, from the frames `history` keeps. `seek`, `project`, and `assess` follow: a read back at a frame is
  `'exact'`. Set it on a voice, or as the new `catchUp` option of a mix or a transport, for every voice that does not say. It
  needs `history`.

- **`remapStretches(remap, duration)` splits a pass where its curve turns back.** Each `RemapStretch` gives a stretch of the pass over
  which the source time runs one way, and the source times it runs between, so a host that fires a source's marks can take each as
  a run of its own.
- `Watched.canSetGrid` and `Hold.canSetGrid(mix)` answer whether a grid written to a mix, or set through a hold, is that mix's alone, and
  not one its transport shares with others.

- `Watched.canPlay` answers whether a mix's own clock moves as frames go by, so a debugger can tell a mix stopped at rate 0, which a hold
  at any rate leaves still, from one it can play.

- `Hold.canStep(ms)` answers whether `step(ms)` has somewhere to go, by the check `step` makes itself. A step the mix's clock
  stops short of, as on a ramp to 0 without a tape, now says so rather than that the rate is 0.

- `Watched.axes` answers how many numbers each of a mix's positions has, as `plot` was last given them, so a debugger can tell the
  shape of a bound.

### Fixed

- Keyframe pacing preserves quaternion, angle and other nonlinear channel interpolation. Handles require a channel that can travel a plain path.

- Keyframe retargets and headings honor lerps that reuse their arrays or probe another subject.

- Keyframe reads release their interpolation scratch with the mix that owns it.

- Copies of a keyframe patch keep the authored stops and channel options, even after its exposed buffers or original options are edited.

- Optional keyframe fields that are undefined at every stop no longer add channels to a patch.

- Keyframe values keep enumerable symbol fields when copied.

- `keys` refuses a handle whose stop gives no value for its channel.

- Paced Bézier paths maintain their distance speed through stationary endpoints and cusps.
- Retargets preserve replacement steps, packed hex colors and lerps that jump at departure.
- Function patches bind options methods to their original receiver, and keys preserve class-backed easing, handles and facing settings.
- Tracks with coincident terminal keyframes hold the last authored value at the end.
- Standalone array keyframes return the whole endpoint when their easing reaches it.
- Function patches keep their own copy of the declared writes.
- Explainer timelines keep following a touch scrub after it turns diagonally, and vertical swipes still scroll the page.
- Paused mixes and transports return Infinity from `next` even without a grid. The ticker still samples a paused mix with live host inputs.

- `played` counts only the time a mix created during replay spent on the transport, including mixes dropped in the same sync.

- Shortening `historyMs` immediately discards or pages expired frames before a late catch-up read.

- Clarify that only a whole-voice fade can extend showing beyond the last pass.

- `timing` accepts `loop: false` as a single-pass override.

- Clarify that a departed voice reports its rate and pass duration from when it left.

- Clarify which reduced-motion settings apply to historical arc handoffs in projections.

- Clarify that a patch can keep animating beyond its part boundary during an arc blend.

- Clarify when an open arc reports its out and end marks after a fade.

- Clarify step counts and the scope of `maxDt` when catching up through retained frames.

- Document how blend members interact with role tags and role probes.

- Keep the previous host mapping and history when a sync fails before committing a frame, and anchor a startup rate only on success.

- Make future clock queries include outstanding replay pauses and preserve those pauses across host rebases.

- Release drops from expired held frames once neither a retained frame nor the tape needs them.

- Refresh owner weights on the frame that resumes from a rebase.

- Run grouped negative rates and ramps through the reverse drive and let forward replay pass those calls.

- Exclude seeks made by reverse-playback listeners from played time.

- Wake paused playback at the host boundary of a recorded jump.

- Keep ordinary rebases off the tape after a drive consumes a grouped rebase.

- Wake every sleeping mix for a pending rate change even when a wake listener drops its own mix.

- Keep repeated zero-rate writes from growing the pace log while the transport is at rest.

- Keep mix wake listeners quiet when reverse playback restores a dropped mix during sync.

- Keep an empty paused transport awake while a recorded call still needs a frame.
- Rewinding a subject drops rest intervals from the abandoned branch.

- A subject dropped during a long pause can still be restored from an earlier retained frame, even when its drop frame has expired.

- Preparing stored history fetches scoped host changes between the subject checkpoint and the requested time.

- Archived announcements made after a same-frame mix drop stay withdrawn when seeking back before the drop.

- Unchanged `ImageData` host inputs compare by their pixel values and image metadata.

- `checkDriver` detects changes to built-in output values and shared references, including within a growing log.

- History journals keep the values readable by retained numbered frames, archive values removed inside a pause, and coalesce repeated writes and snapshots in a standing frame.

- Restoring an archive keeps send counts and input records with the subject life that recorded them.

- Projecting a frame keeps subject-only host refreshes separate from the mix-wide host fields.

- Repeated rewinds reclassify pending subject records by their meeting frame, and consumed records can be collected immediately.

- Prepared history uses the latest archived row when paging replaces a record in the same frame.

- Paging keeps the next beat a waiting voice can hear after another mix leaves its transport.

- History waits for the host clock to reach an announcement before archiving its time.

- Restoring archived history fills gaps between snapshots still held in memory.

- In-memory history preserves callable replacement values in snapshots and captured bases.

- Custom marks reached after a backward start keep their first forward crossing through later reversals and clock compaction. An owner’s direction counts toward the child’s opening direction.

- Score anchors release expired voices even after the anchored voice has begun playing.

- An arc’s empty parts neither carry its fade nor take subjects from a replacement donor.

- Owner timing reports its natural playing stretch separately from its fade-limited shown stretch.

- Timing accounts for a scheduled arc fade that releases the enter before it stops.

- A fade scheduled after a reversing arc leaves no longer moves its parts’ handoff marks.

- Mark listings stay current when an arc is released or a part is canceled.

- Nested mark reads during index settlement see marks from the voices directly.

- Mark listings omit planned starts for voices scheduled to finish before they can begin.

- A reduction callback can read marks and other mix state without calling itself again.

- Timing uses the live transport drive to date starts and pass ends, and omits passes the mix clock never reaches.

- Default timing accounts for subject fades on voices with unnamed subjects.

- Timing remembers the stagger a departed subject played by.

- Timing extends a subject’s stretch through a fade only if the fade begins while its passes are showing.

- Timing reports a zero-length playing stretch when none of the requested subjects reach the voice.
- A stateless CPU subject sought to before its first probe of a new life counts from its own origin.

- GPU weight clocks ignore CPU lane fills that the subject did not read.

- Seeking into a gap after a subject drop resets its GPU clock to count from its origin.

- Development WebGPU stack diagnostics keep one map pending and handle mapped-range failures.

- A failed WebGPU fold preserves the fallback reasons from the last completed fold.

- Replacing GPU subjects releases cached readback arrays from the previous registration.

- WebGPU readback queues uncopied channels when all three staging buffers are busy.

- WebGPU readback uses the preceding fold after control changes and discards stale copies across failed folds and backward seeks.

- A CPU fold after a seek can resume a newer GPU weight clock from its restored step.

- WebGPU rewinds its sample clocks to the mix grid before seek listeners can fold.

- WebGPU fallback warnings distinguish channel names with commas and warn once across write orders.

- WebGPU shaders get correctly rounded absolute lag when a long stagger needs a delay anchor.

- WebGPU leaves staggered loops on the CPU when their relative passes exceed shader clock precision.

- Staggered WebGPU loops hide when their owner takes away their clock.

- WebGPU stand-ins read inherited channel values and accept folded ink poses on color blend channels.
- Packed ordered colors move through OKLab, with ordered ink taking the short way around hue.

- Delayed retargets leave at the measured speed even when their clock rate changes during the delay.

- Fixed-step seeks restore the ticks, callback weights, and reduced-motion calls from each recorded read, including across handle rebuilds.
- Fixed-step history stays bounded when a patch’s sampler throws.

- Vector drifts with length settling use one speed across straight, hue, and rotation coordinates.

- Retargeting takes a speed from pulls only when the subject and channel were read in both recent pull frames, by a pull or a probe. A probe of a subject never costs a retarget its speed.

- Isolated weight reads and spatial cutoff diagnostics count elapsed time from the same origin as probes.

- Vector rest reads honor custom equality on scalar, wide, and nested members.

- Packed vector folds initialize custom member accumulators with the member’s copier.

- Vectors honor changes to a member’s scale or interpolation after construction.

- A one-second step cap keeps all sixty ticks on a 60 Hz grid.

- Wide vectors reject short contributions when a cue supplies axis weights.

- Pass completion and fades settle in the order their edges were crossed, even when a voice or its owner turns or pauses between syncs.
- A replacement plot supersedes earlier placements during a seek or projected replay, including placements recorded inside a grouped call.
- Idle pauses reclaim dropped indices and expire gridded subject history while preserving earlier retained frames.
- Probe and pull use the same clock-driven signal weight for a stepping patch until its sampling time changes.
- A sync retries the span fit owed by a child that retired before a fit callback threw.
- Shared announcements and departure marks age from the earliest sampling mix even when the final member holds its frame.
- Cross-mix anchors and first-frame pins settle before voices start, including on gridded mixes and in replay.
- Nested probe, pull and rest reads during a role probe use the isolated mix and leave live subject records alone.
- Booker registration and gain changes on rest-based channels preserve exact past projections without history.
- History replays cues made by a pull iterator before sampling its rows.
- A new placement refreshes spatial finders immediately, including on a paused mix.
- Retired motion handles can read retained samples at explicit times for subjects their voices reached.
- Penner bounce easings reach their intermediate contacts exactly.

- A retarget released during a nested sample starts from the updated predecessor, including when rebuilding retained history.

- CPU and GPU waves take their scheduled jump even when the computed cycle is rounded just short of it.

- Backward velocity reads sample the entering side of a remap jump or loop seam, including the callback state and the rotation used for quaternion velocity.

- Reading a motion from its retarget callback no longer recursively releases the same retarget.

- After a seek, landsIn accounts for retained changes that playback has yet to reach.

- An unread spring rewound into its stagger keeps its handle from reporting that it has landed.

- Landing queries recognize stationary tweens and final linear plateaus, and agree with the sampled step at rounded boundaries.

- Paced Bézier paths extend along their endpoint tangents when the easing overshoots or undershoots.

- Current-frame velocity reads include subjects held at their start during reverse playback.

- Velocity reads use pass zero before a frozen start and give zero after a staggered subject finishes its passes.

- Sibling waves inheriting options from an unplayed patch each take their own snapshot.
- History-free traces release temporary stagger answers at the next frame.

- Replayed drops and voice controls retain their original phase relative to the frame’s read.

- An immediate subject fade preserves the state already available to existing projections.

- Long-lived voices let collected object subjects go after their subject fades finish.

- Canceling a fade before a voice has shown a frame lets it start with its ordinary envelope.

- A stagger reservation from an unprobed motion revival no longer keeps an expired voice’s journal registered.

- Object-spread copies of patch and blend selector settings preserve access to state through `keep`.

- Fading a subject leaves shared motion runs intact while another voice still reaches the subject, and ignores subjects outside the fading voice’s target.

- Timing and untimed motion changes respect the stagger a subject already met, including a meeting made inside the stagger callback.

- Branch switches and archived voices preserve the order of stagger answers and subject departures during replay.

- Retiring a motion voice preserves its runs for explicit-time reads and for a later subject drop, even when several voices or mixes played the patch.

- Repeated switches between saved branches no longer grow the stagger journal at a fixed frame.

- An immediate subject fade also removes the frozen frame before a scheduled start.

- GPU keys use the voice clock for stops and easing jumps, and leave continuous segments on the CPU when f32 would change their values beyond tolerance.

- GPU angle keys use CPU folding when a held easing level rounds across the half-turn cut.

- GPU ink keys preserve which stop supplies the hue when chroma is near the gray cutoff.

- GPU motion rows preserve the side of a half-turn cut for an angle held at its release or goal.

- Cached GPU kernels respect device buffer limits, including development overflow flags when reused in production.

- GPU folds restart when a host callback registers replacement subjects, keeping fields and rows aligned.

- GPU shader editing runs at most two compilations per side and keeps only the newest waiting shape.

- GPU reads return null from the moment mix close begins notifying registry listeners.

- GPU frames that need no kernel clear readiness for the previous kernel.

- GPU folds allocate and retain the output buffer usage required to reset overflow diagnostics.

- GPU pipeline failures report the pipeline error when shader diagnostics are empty.
- A span whose owner is sought back while its children play keeps its layout when an earlier child ends again. It was fitted
  again there, counting children still ahead of its clock as playing, so the others changed speed.

- An owned clock write made during sleep is dated from the wake even if an owner seek has already put the child back on an earlier clock.

- Paused history frees superseded same-time rate writes whose frames can no longer be restored.

- After loading history, new same-time clock writes are ordered after all restored writes.

- Nested anchored fades subtract each inherited opening hold only once.

- A nested ramp dates crossings in mix-time order when an owner above it reverses.

- Timing queries, booked calls and held clocks preserve the exact endpoint of a ramp to rest.

- Motion history reads use the current history window when its length changes within a frame.

- Restoring a sleep leaves earlier wakes at the same mix time intact.

- A forward child seek or rate change made at the same owner time as a backward write leaves that older write in effect behind the boundary.

- Refitting a staggered span keeps a successor at the same point in its predecessor’s playback when the rate stays the same.

- A span can find a finite speed that just fits its budget and can fill spare time with very large slowdown hints.

- Fits piped after `conclude` see non-skippable children as still playing.

- A span can retime large batches without exceeding the JavaScript argument limit.

- A span waiting past its budget for unresolved anchors reports no spill until there is a child to place.

- A child cued with a past earliest time keeps that start time when `conclude` or instant spill jumps it to its last frame.

- Children in a `together` span start independently of the other children’s earliest times.
- Sleeping cues, fades and motion retargets use the wake recorded on the selected tape branch. A new call on any mix can replace the future wake for the whole transport.

- Stagger journals follow their voice across grouped replay and paging, so returning to a saved branch reuses its answers.

- Projection stages keep anchors to departed voices, including voices that leave during the projection.

- Read-ahead uses recorded reads when deciding whether a resting fade finished in a paused frame.

- The next sync fits a span child whose replayed cue joined the span before its fit threw.

- Tape stamps follow entries discarded by custom tapes without eviction notices, and the surviving head retains its frame when several entries are removed.

- A fade ending before the selected branch’s first call keeps other branches’ stagger answers intact.

- An unread projection keeps its chosen branch’s stagger answers when the host switches branches or starts a new one.

- Grouped calls replay each mix’s read phase and wake time by slot, including mixes remade during replay. Late standalone controls stay out of the recorded frame’s first read.

- A projection keeps each mix’s sample and sleeping cues until that mix advances on its grid.

- Replay waits out a grouped rebase’s recorded pause before making the resume frame’s calls.

- Debugger reads from prepared pages restore motion stretches for every voice sharing the motion.

- A projected `from: current` cue can take its starting pose at the stop where it starts.

- Timing reports anchors that the next sync will place while a reverse drive is held.

- Projections use the current clock rate when choosing stops for host-pinned starts.

- Projections refit waiting span children when an announcement resolves their `earliest` anchor.

- Disposed seek and wake subscriptions release their callbacks even when the unsubscribe function is retained.

- Seek notifications go to listeners registered when the seek lands and skip mixes dropped before their turn.

- A mix dropped from its transport refuses new `onSeek` and `onWake` subscriptions.

- A rate ramp that reaches a completion edge before reversing publishes the resulting out and end marks immediately.

- A projected rise clears the previous rest fade’s subject flags, so a later rest fade reads those subjects afresh.

- Rewinding keeps a reversing owner live while a quiet child is returning toward its passes.

- Tape replay fits an entire blend together and keeps an arc’s replacement velocities consistent with its original cue.

- Tape replay places an anchored child before starting it, so it respects the current anchor’s mix-time floor.

- A replacement cue leaves its donor and motion unchanged if refitting the donor’s span fails.

- The due queue releases peak heap storage after a temporary burst and sizes timed and every-frame pruning independently.

- A delayed reverse cue with freeze before shows its opening frame while it waits, including after a pending rate flip, and from the first read after the flip.

- Before play, changing the rate of an endless loop updates its opening direction, and pausing a reverse cue holds its first frame.

- The scheduler visits finite voices on the sample that reaches their completion edge even when clock inversion rounds to a later time.

- A paused voice frozen at its end can rest until its clock or stagger changes.

- The runtime warning for undeclared patch writes names enumerable symbol keys.

- A frozen voice updates when a grid change moves the mix sample backward.

- A fading child stays hidden until its anchored start even when its owner already reads the local start time.

- Voice and subject fades complete at their recorded deadline even when subtracting the start would round short.

- The `Mix.inert` documentation links directly to the `scale` signal helper.
- Means keep averaging through a replaced interpolation, and mixes honor merge changes just as standalone folds do.

- Array means can declare their stored width for pull, including a one-number array.

- Seeking restores role bands from silent frames and from frames where a channel threw after the band changed.

- Cue rejects distinct stock channels whose matching kind labels no longer describe their arithmetic.

- Role vectors pick each stock last member by weight, break ties by cue order, and blend custom interpolations.

- Early child reads refresh changed owner inputs using the original frame gap.

- Dry reads at zero weight turn off replacement bands for both keyed and function patches.

- Retrying a failed patch sample keeps the frame gap without stepping again.

- Wide custom channels keep their interpolation receiver alongside ordered color members.

- Roles keep custom interpolations separate when multiple fields share a reusable result buffer.

- Custom means keep their interpolation results stable across contributions and folds.

- Roles fill short scalar vector contributions from rest, like ordinary vector folds.

- Early reads hold a subject’s fade-in at the start of its fade-out, even before its first probe.

- Flat vector roles preserve overlapping input buffers and use circular means for nested heading axes.

- Roles include later voices that become subject-specific during a nested probe.

- Layered angle mixes preserve the role mean when headings cancel over a rotated layer.

- A debugger hold coalesces consecutive deferred rebases, keeping their order around other clock calls.
- GPU-only motion reads prune obsolete versions of the current stretch as history expires.

- GPU motions retain sub-f32 timing at tween jumps and bounded glide crossings.

- Native GPU folds, hosted stand-ins and CPU probes share shader sampling clocks across silent reads, subject drops and seeks.

- GPU length-settled motions use the CPU’s settle decision at release.

- GPU motion initializers wait until each subject first shows at a readable weight.

- Shaders that read a pass index outside the GPU’s signed 32-bit range fall back to the CPU.

- Authored WGSL private variables restart at their declared values for each voice and subject.

- Unusable GPU stand-ins are rejected before calling hosted shaders or motion initializers.

- GPU folds skip cached stand-ins whose subject or output buffers exceed the device limit.

- GPU sides keep shared motion starts until the last registration leaves, including starts cached before a failed fold. Long-lived sides also sweep dead motion registry entries as new motions arrive.

- GPU folds release packed voice owners when subject registration changes or no channel folds.

- A failed GPU fold releases the watch borrowed by a detached mirror of a shared motion.

- Shader table reads on the CPU round coordinates to f32 before choosing a texel, matching WGSL.
- A motion only the GPU engine folds keeps moving in production until every subject lands: `inert` and a handle's `landed` and
  `landsIn` count subjects the CPU has never read.

- Weight signals and function patches measure dt from the last probe of their subject, including when a lane filled a skipped frame.

- Wide tween lanes preserve the enclosing contribution when an easing’s nested probe grows the lane table.

- A failed keys easing leaves its weight signal’s last successful sample time intact.

- Replacement bands change only when their subject is read.

- Tween lane refills preserve the first held sample when a staggered subject is before its start.

- Projecting an unread motion subject leaves its first live stretch to its first live probe.

- State kept by a throwing patch or weight callback belongs to the subject whose read created it.

- Array callback patches receive the same lane assignment and outline reason whether a probe occurs between cues.

- Keys lanes evaluate host easing after each subject’s weight callback.

- Qualification retries a failed motion sample and releases the retired lane or crowd seat once the sample succeeds.

- Bounded voices let abandoned subjects be collected even when their patch state refers to them or a wide voice is active.

- A nested probe that grows the lane table preserves the enclosing tween contribution.

- A failed lane fill releases its temporary references to subjects.

- A subject first probed inside a bound keeps its bounded contribution on same-frame refills.

- Future bounded cues query their finder only once they can contribute, including while frozen before their start.

- Expired event voices release their off-lane reach when queued retirements are compacted.

- Packed keys crowds return the authored value at an exact interior stop.

- Bounded voices release collected subject records while an unbounded general voice remains active.

- Blend selectors keep their state through member rebuilds and share it with surviving projected members.

- A same-frame finder result belongs to the placement it found, even if the index is reused.

- A shared transport releases an orphaned debugger hold after its last listed mix is collected.

- Watch subscriptions preserve frame delivery across failed syncs and advances made while unwatched.

- Bound diagnostics sample weight with patch state and the engine’s reduced-motion timing.

- A debugger hold schedules grid and tape deadlines at its playback rate and wakes hosts when that rate changes.

- Moving a ball along an axis its source ignores leaves cached spatial reads valid.

- A retired blend releases its selector cache even when the host retains a voice handle.

- Current-time projections reuse the blend selector and finder results already sampled live.

- Blend selector reads share one cache revision across lanes, probes, and read-ahead weights.

- Debugger sample times account for grid changes recorded ahead on the tape.

- A failed debugger hold preserves host clock writes accepted during acquisition.

- An around ball keeps its center weight when it shrinks to a point.

- A held step wakes the remaining mixes when a wake listener drops its own mix.

- Bound diagnostics check a placed unit subject keyed by `undefined` and sample the full ring when its buffer grows.

- An around selector gives the first blend member its full share outside the ball.

- A registry listener stopped during a notification no longer receives that notification.

- **`checkDriver` checks a scene whose rate goes below 0.** Running back discards the frames it passes, and the checks sought those by
  their numbers, so a correct driver was reported for a seek that threw or for output from another part of the scene. They seek and
  compare within the longest
  stretch played forward that is still there.

- **`checkDriver` shows how two outputs differ.** Fields holding `undefined`, holes, an array's own fields, `-0`, and a bigint or NaN
  beside its text all printed alike on both sides, as did outputs that differ past what a problem has room for. Those now give the
  place and the two values there.

- **`checkDriver` draws a driver that doesn't restore where its seek lands.** A host that scrubs calls `frame` there, and the check
  went straight on to the next frame, so a driver that threw on that draw passed.

- **`checkDriver` reports a driver whose `close` throws.** It dropped the error and returned no problem, so a driver that failed to
  free what it holds passed.

- **A watcher that syncs and reads the mix more than once each time it is called no longer hangs the host's `sync`.** Each frame it
  completed was handed over in the same delivery, which so never ended. Frames it completes now wait for the end of the host's move,
  and those completed there for the next move, where of the frames begun while handing over a watcher's own only the newest is kept.

- **A watched pose holding a view whose buffer was transferred away keeps its other fields.** The snapshot came out empty. The view is
  kept as it is, and a pose or sample made of one no longer throws.

- **A class instance in a pose keeps its class.** One nested in a record or array came back as a plain object without its methods,
  and so did one held whole by a channel when read by `project(m.now)` or kept as a sample. Each is now kept by reference, as the
  guide says, so a patch should return a new instance rather than change one it returned.

- **A watched pose keeps the symbol-keyed fields of its plain objects and arrays, as `Cloned` types them.** The snapshot left them
  out, so a watcher reading one the types gave it threw.

- **`inert` stays false on a mix made alone while a rate below 0 runs its clock back.** Paused, turned back and rebased, it read as
  at rest, so a `ticker` stopped with the mix still to move. A mix on a transport read so too, though the transport did not, and a
  GPU mix could show the last frame's values again.

- **A dropped mix's own grid stays as it was at the drop.** A `seek` on its transport that left it dropped still took back a grid set
  on it after an earlier seek back, so its `grid` and what it sampled changed. A seek to before the drop still puts the mix back on
  the grids the tape recorded.

- **`drain` inside a read throws.** A step that sent an event, drained the mix and then threw had handed the event out already, and
  sent it again as it was stepped again.

- **A mix made on a transport from inside a read of that transport's mixes throws.** A patch that made one on the transport it plays
  on changed the transport's mixes and score partway through the read, where dropping a mix there already threw.

- **`project(m.now)` reads what `probe` does, whatever left the transport in that frame.** After a mix, or one beside it, was
  dropped, it read the frame as history kept it, from before a `mute({ over: 0 })` made since. For a mix that a new call after a
  seek back took off with the branch it joined on, it threw that the mix is not on the transport.

- **A call asks `reduce` once, before it changes anything, and tells `onWake` after it is done with the answer.** `mute` asked for
  each voice it faded, so a `reduce` that threw at the second left the first fading and the tape without the mute. An `onWake`
  listener that `arc` told read motion as it was when the arc was cued, so one that turned `reduce` on and released another arc
  still got the blend's lead. A handle's `fade`, `rise` and `release` ask once too.
- `marks` between a timestamp it gave and the same one lists the marks at it, where a rebased host clock could round
  them out of the window.

- `timing` reads an owner's eased remap on the side its clock runs on: with the mix running back, a child's `rate` at
  a corner of the curve is the one it goes on at, and a child that has left has the rate it left at. A child gives its
  `pass` length once its owner's clock is past the remap's window and moving away.

- `timing` gives when a voice starts and shows where its owner's clock runs back to 0 or past it, then turns and
  comes to its start, as playback does; it had the voice never starting.

- `marks`, `Watched.marks` and a booker list an announced mark that a clock running back has left ahead of it at the
  host time it was announced for, passed or still to come, where each sync moved it later; a debugger plots one
  passed since the clock was told to turn back at the mix time it was passed at. One announced for a time ahead
  while the clock runs back keeps that time.

- `marks`, `Watched.marks` and a booker date a mark a mix played and ran back from by what it played: one on
  the forward half of a ramp that reverses stays listed once the clock is back below it, one played at an
  earlier rate keeps its time however far back the clock runs, and a dropped mix lists no mark on an upswing
  the end of its history would have stopped it short of.

- A motion on a color channel contributes nothing while its coverage is 0 or below, as keys do. An ease or a spring that undershot on
  `ink()` took other voices' colors away, and one that landed on a coverage of exactly -1 on `ink(last())` or `color(last())` was drawn as
  a multiply layer. `read` and a retarget still see the signed numbers.

- A motion on a blend mode's channel shows on lanes where it holds a folded pose, such as `color(multiply())`'s. Once any mix had played a
  motion on more than four axes, the pose was read as no color.

- A motion on a `vec` with an `ink()` member keeps the chroma of a pose that blended two hues. A tween, spring or glide from one dropped to a
  duller color on its first frame. The chroma now moves on its own axis, with its own speed.

- An ease or a spring that runs past gray on `ink()` holds a chroma above 0. It held one below 0, which took color away from the other
  voices.

- A tween on `ink()` retargeted in flight starts at the color it had. One released while an ease held its coverage below 0 took the new
  target's color at once, and one released close to gray took the new target's hue.

- `layHex`'s docs say when `divide()` undoes `multiply()`: with the same opaque color, where none of its channels is 0.

- A contribution to `ink()` with coverage below 0 takes its chroma away along with the rest of its color. The chroma was added, so red
  less a fifth of itself came out more vivid than red.

- A `color()` or `ink()` value with no coverage contributes nothing. A key whose ease ran past its start to a coverage of exactly 0 kept
  some lightness and hue, which tinted the other voices. The GPU's `color()` did the same.

- `checkPatch` refuses a `clone` that splits memory the state holds through two `SharedArrayBuffer` objects, as two `structuredClone`s of
  one give. A write through one no longer showed through the other.

- `checkPatch` no longer reports a subject holding a small Node `Buffer` as changed when the patch makes a scratch `Buffer` of its own.
  The two share a pool, and the whole pool was compared. A subject that holds a view but not its buffer now answers for the bytes viewed.

- `checkPatch` finds a `SharedArrayBuffer` a `clone` shares while a worker toggles its first byte. A write put back at the wrong moment
  passed the two for separate memory.

- `checkPatch` refuses a `clone` that copies a callback without what the callback's `prototype` inherits. Instances made with the copy
  lost the inherited methods.

- `checkPatch` refuses a `clone` that copies an array into an ordinary object with an array's prototype. The copy has no `length`.
- **A tween read before its release stands at its start.** Under an easing that jumps at 0, as `jump: 'start'` does, it read as already
  past the jump. The GPU's copy does the same.

- **A motion patch's own `read` gives the velocity on the side its clock runs on to.** At an easing's corner on a voice running back, it
  gave the slope of the segment just left, where the handle's `read` gave the one ahead.

- **An easing asked by a motion patch's own `read` may not change a mix that plays the patch.** A `cue`, `seek`, `rate` or `to` there
  throws, as in any other read. The mix could move on halfway through the value it was asked for.

- **A motion patch two voices play keeps the stretches either may still read.** One in a mix without history, or on a clock further on,
  let go of what the other still had to play, seek back to, or project.

- **A motion patch several voices play reads and retargets each subject on the clock of a voice that plays it.** It asked only the voice
  cued last. So `read(subject)` gave undefined, and `to`, `set` and `push` landed a frame late, where that voice played other subjects
  or had ended while another mix played on. `handle.landed` could wait on a subject its voice does not play. A patch also no longer
  keeps a record of every mix it was ever cued on.

- **An owner stands still up to a jump in its remap, not from just before it.** A stepped owner read as moving 1e-7 ms short of the
  step, and a function curve was called past 1 there, or below 0, though its pass was not over.

- **An owner's children never step back at the end of a remap whose curve ends a rounding off 0 or 1.** Over a long window the overshoot
  could reach a child that starts just past it.

- **An owner remapped by a smooth function stands still to the end of a hold.** Just before the release its children's clock read as
  running back, so `describe` and a child waiting on it said it moved.

- **A voice remapped by a Bézier reads the speed it leaves a vertical point at.** Where the curve turned back there, its velocity had
  one sign both ways, wrong for one of them.

- **A retarget under a function easing that starts at rest no longer steps back first.** For one like `u => u ** 1.1`, which settles to
  a speed of 0 slowly, blits took it to start at a speed and bent the way against it.

- **`remapStretches` finds a function easing's turns where they are.** It lost a peak it had read, ended a hold up to 4 ms early in a
  1000 ms pass, and spread a jump back over the hold after it. A jump back in a function now has a stretch of no length, as the
  same jump in a `linear` easing does.

- **`remapStretches` keeps a jump back at no length whatever the curve does next.** One that went on the same way, or held,
  stretched the jump over that time, so a host crossing marks met those the jump passed late.

- **A read back of a weight built on an input and `around` reads the ball where it is now.** With `history.inputs`, a weight such as a
  `level` times an `around` was recorded whole, so `project` gave the ball where it had been, though `around` alone read it where it
  stands. Each input under the weight is now recorded apart, and the weight worked out again. A weight is still
  recorded whole where a follower such as `slew` is over the ball, or an input is flagged by hand, not made by `input()`. Pass
  `input(read, of)` everything `read` reads as a signal: a plain variable beside the signals in `of` is read as it is now.

- **Recording a weight's inputs costs less with no `store`.** A weight that is a `level`, under `history.inputs`, took 12% off its
  frame at 10,000 subjects: what history let go of was copied out for a store the mix did not have.

- **`inert` stays false until a span whose children have all played reaches its coast.** A `ticker` slept as the last child came to
  rest, so where the span's budget ran on past it, or its coast fell in that same frame, `played` never settled, nor `done` for a
  span that does not freeze.
- **A callback that reads a second subject while a first one's `from: 'current'` start is worked out gets its real pose.** It read the
  second as if the voice left it from rest, and the voice then really left it from that wrong pose.

- **A spring on an `affine` whose x and y scales have both overshot past 0 plays on through a `to` or `push`.** The matrix then reads as a
  half turn, so the spring turned half a revolution on its way to the same target, or back from a scale of 0.

- **An `affine` going to or from a scale of 0 holds its rotation.** A matrix scaled to 0 has none, and was read as unturned or a half turn,
  so a turned subject also spun as a `lerp`, `tween` or `spring` shrank it to nothing or grew it back.

- **A seek into paged history takes the fixed steps play took under `maxDt`.** For a subject not read every frame, it stepped at each
  transport frame instead, so a stepped patch came back in a state play never reached. A store now holds the frames each capped step was
  read in; one written before this keeps the old answer.

- **A debugger sees reads made through a method bound before it began watching.** `Watched.watch` swapped `probe`, `pull` and `drain` on
  the mix, so `const probe = mix.probe.bind(mix)` went unrecorded, and a wrapper of the host's own was put aside while watched.

- **A motion change made by a release's own callback, on a patch sampled on no mix, lands on the stretch playing at its time.** The
  stretch before the release was let go of first, so a `set` made in `ms` for an earlier time headed for the later target.
- **`result.length` says where the children a span played ended, once a child that never started is taken out.** It said the time the fit
  was made, though nothing had played since the last child ended.

- **A span lays the next child out after the last one to start.** Children `rank` or `earliest` had started in another order than they were
  cued in went back to cue order once playing, so a staggered child could start too early.

- **A sibling cued just after a `seek` puts a finished child back in its passes waits for that child.** A child frozen at its end, or kept
  quiet past it under history, still counted as done until the next frame, so the sibling started alongside it.

- **Four fixes to reading back what a store 2.0.0 wrote.** Going back to controls from before the first clock the store kept no longer throws.
  A rate change is no longer taken for a seek, which put a voice's marks elsewhere. A read from before a child's rate was written, on an
  owner's earlier pass, gets the rate it had then. State a `seek` with `state: 'keep'` sent back starts afresh past where it landed.

- **History keeps the motion a child is read back by where its owner dips onto an older clock, or an arc holds it.** The bound on what is
  let go ran each logged clock over the owner's times, so a dip between two syncs, or an enter an arc held, could lose what a read back
  asks for. It now follows the clock the voice ran on.

- **A fade out backdated past an earlier fade and rise holds the fade in where it stood then.** `fade({ at })` on a voice whose fade in had
  since finished forgot the time an earlier fade had held it, and read too high a weight.

- **A voice faded out while it still climbs back from an earlier fade only falls.** The climb ran on under the new fade, so the weight could
  rise first, and one turned around again could jump. A subject faded out of such a voice falls the same way.

- **A mark at the furthest point a ramp through 0 reaches is found.** A clock ramped from 3 to -2 over 100 ms reads 90 as it turns, and a
  mark there could come out as never reached, by the rounding of two ways of working out the same turn.
- **A patch's `clone` can no longer change a mix while `project`, `timing` or `cue` copies its state.** A write there, such as a
  `touch`, went through while a subject was fading out; it now throws, as from any other patch callback in a read.

- **`timing` and `project` place a voice anchored across mixes as the next `sync` does once an earlier mix has dropped.** The
  copies they read stood in another order than the mixes, so a follower in a later mix could read as `waiting` on a lead that the
  next frame started.

- **A mix made inside a `Mix.call` leaves its transport on a seek back to before the call.** The call made again on the way forward makes
  another, so each replay left one more mix on the transport, playing over the last, or was refused where the mix has a name. Take
  the mix from the latest run of the call.

- **A change made in a `Mix.call` that first read the mix as `inert` counts from the next sync on replay too.** Live it waited for that sync,
  but a seek back and forward started it at the call's own time, older by all the time slept.

- **A retarget refused because `stagger` threw changes nothing.** The subject it was to bring back from a `fade` came back anyway, and after a
  seek back the branch still picked lost its `stagger` answers, so a subject could start at another delay.

- **A `stagger` answer given before several branches of the tape part serves each of them, whatever order they are made and picked in.** A third
  branch could take it from the first, which then asked again and started the subject at another delay. It also holds
  once the call before the branches has aged out of `history`.

- **A branch begun from a paused frame takes no `stagger` answer from a later frame of the same pause.** At `rate` 0 every frame shares one
  mix time, so the later answer counted as given before the branch began.

- **A seek ahead that throws puts every `stagger` answer it used back.** With no other branch on the tape they were lost, and the next
  meeting asked again. Each retry also left another voice's answers in memory.

- **Two branches of the tape whose calls fall at the same host times each keep where their own were made.** With a tape that has no `idAt`, or
  one that leaves some calls without an id, the later branch's calls took the place of the earlier's. Back on the
  earlier branch, a seek could stop short of a call it should have made, and a handle could answer for the other branch's cue.

- **A recorded call that throws as a sync makes it again is not made a second time by the next sync.** The next sync cued its voice twice.
  The call now counts as made, and a seek back and forward makes it afresh. With a tape of your own that lets go of an entry
  thrown out of `redo`, a seek that failed this way lost the call for good.

- **A mix dropped to start a new branch of the tape leaves its `stagger` answers with the old one.** Back on the old branch, a subject
  met again asked `stagger` anew and could start at another delay.

- **`onSeek` and `onWake`, a mix's or a transport's, throw when called inside a read.** A patch, `stagger`, or `reduce` that subscribed kept
  its listener after a seek back to before the read that added it, and each new read could add another. The function they return can still be called anywhere.

- **A listener added to a mix while a seek or a wake is being told waits for the next one, whichever mix or transport it is on.** One that a
  transport's listener added to a mix on it, or that one mix's added to another, heard the event that added it.

- **`of` on a transport's projection says a mix is not there at the time read.** It said the mix was not on the transport, though a
  dropped one can be read at an earlier time.

- **A `trace` on the mix's own grid counts its two ends and the recorded calls against the million-time limit.** It counted only
  the grid's boundaries between the ends, so a window could give more times than the limit documents.

- **A ticker's first `hold` calls no `after` callback before a mix is added or `wake` is called.** Its first frame counted as woken, so
  the callback ran once with nothing to show.

- **A cue placed by an `all` or `any` that lists no anchors throws.** `{ all: names.map(…) }` over an empty list was taken, and the voice
  waited forever without a word. Leave the anchor out where there is nothing to wait for.

- **A `blend` whose `stagger` or `subjects` throws names the member it threw for.** The error reached the host bare, with no `member`
  index or `cause`, which `Mix.blend` promises for any member it refuses.
- **A `fade` or `rise` made while a mix slept waits for the next sync again once a seek back to before the wake is followed by a new
  call.** It kept the old wake's time, so the new run held it until then. With no new call it plays as it did.

- **`when` of a time right at the edge of `history` still answers when the clock got there.** After a pause at that time, the next sync
  moved the answer to when the clock ran on.

- **A `book` with `late: Infinity` takes an announced mark that passed between two syncs.** One outside `ahead` at the sync before
  it was let go of before the booker saw it.

- **A transport with no `history` keeps an announced mark until its host time, and no longer, while its clock runs back.** On a ramp
  that turned, a mark still ahead could be let go of. At a rate below 0, marks already passed and clocks already replaced built up in memory.

- **`when` on a transport running back answers the host time its clock read a time at, the present one included.** With no mix on it
  and a rate below 0, `when` of the time it stood at gave the host time the rate was set.

- **A transport with no `history` lets go of a mix's announced marks when it drops the mix.** Those ahead of a paused clock stayed
  in memory for as long as the clock did.

- **`announce` wakes the mixes that may act on the mark.** A ticker asleep over a mix with a `book` stayed asleep, so the booker never
  saw the mark until something else woke it.

- **A ticker over a `grid` runs `after` once a boundary, on the first frame at or past it.** A frame up to 1 ms short of it ran them on the old sample, and the next ran them again.

- **A ticker over a `grid` whose clock goes back syncs at once and waits for a new boundary.** It skipped every frame until the
  clock had caught up with the old one.

- **A ticker sleeps when the `next` of one mix takes off the only other mix that needed a frame.** It ran one more sync.

- **A mix whose `inert` throws no longer stops its ticker.** The error is thrown again on a microtask, as one from `sync` is, and the mix counts as needing the next frame.

- **A mix whose `onWake` closes the ticker adding it is let go of.** Its listener stayed attached, and the mix on the closed ticker.
- **A moving `quat` retargeted by `keys` from `from: 'current'` stays a unit quaternion.** The correction that keeps its speed was
  added to each component, which took it off the unit sphere through the first segment. It now turns the rotation, for
  a quaternion inside a `vec` as well.

- **A moving subject retargeted by `easeInExpo` or `easeOutCirc` is no longer thrown far back from its target.** Their fitted data
  left 0 at slopes of 977 and 1489, which their functions do not have, and matching the subject's speed took that slope
  back over the whole segment. `easeInExpo` now starts slowly and `easeOutCirc` vertically, so their values change a little.

- **A `face` turns the way its subject is really traveling in four cases it got wrong.** It follows a `lerpBy`, or a channel's
  lerp, that does not run straight. At a stop it keeps the heading the easing had reached there. Where a curve stands
  still for a moment it keeps the way it came. And two stops at one phase are a jump, which turns nothing.

- **A `keys` track that travels a path keeps its `pace` and its handles when it leaves `from: 'current'`.** `pace: 'path'` was dropped
  for the whole track, and the first segment ran straight past its stop's `in` handle. The path now runs from where the
  subject is through every stop after phase 0, and `face` turns where the position does.

- **`pace: 'path'` holds its first and last stops as authored** whatever its easing gives at 0 and 1, as every other track does.

- **A copy of a `keys` patch that gives it a `face` it cannot play is refused at `cue`.** A face whose channel was not in
  `writes` was dropped without a word, and one following a channel no stop keys crashed at the first sample.

- **`keys` honors options a class gives as methods.** It spread its options, so an inherited `delayBy`, `easeBy`, or `lerpBy`
  acted on a copy of the patch and not on the patch itself. Each is called on the options object it came from.

- **A `keys` patch shares no plain-object stop value with its author or with a standalone sample.** Editing the object a stop
  was made from, or one `at` returned, changed what the patch played next. Only arrays were copied.

- **`keys` takes every channel a stop's `delta` holds as its own, one not enumerable too,** as a mix does, and never mistakes a
  method every object inherits for a channel's `handles`. A channel named `toString` with a `lerpBy` threw.

- **A backward `square` or `saw` wave jumps at the same time on the CPU and the GPU.** The CPU added the starting phase
  before it wrapped the cycle, which could round to the other side of the jump and write the far peak for a frame.

- **`wave` reads its options by name, so ones a class gives through getters count,** as they did for a copy of the patch. It
  spread the object, which dropped an inherited `shape`, `cycles`, or `phase`. A copy whose `wave.kit` only inherits a
  channel is now refused, as `wave` refuses it.

- **Two copies of a `wave` that share one options object each play what it held when they were first cued or called.** An
  object edited between two cues played its older depths for the second as well.

- **A child whose clock is written often keeps when it first read a time that the first of two seeks of its owner in one frame
  took it past.** Once its older clocks were let go of, a subject whose `stagger` fell there was dated from later.

- **A `ramp`'s stops with no place land exactly on the places a number can hold.** A stop spread to 5 landed at
  4.999999999999999, so a read at 5 fell past it and gave the next segment's value where that one steps at once.

- **A show whose kind throws comes off the mix, and throws the kind's error, even where the mix's `reduce` callback throws
  too.** The cleanup asked `reduce` how long a fade of 0 ms lasts, and left the first cues playing. A handle's `fade({ over: 0
  })` no longer asks either.

- **A named cue whose kind makes one voice with a name of its own answers to both names.** The cue's name replaced the voice's,
  so an anchor to the voice's name resolved with two layers and never with one.

- **A show played on a `score` puts every cue on it.** Only the show's owner was, so an anchor or a `book` naming the score
  missed the show's cues and their hits.

- **An arc piece in a show that a kind names after one of the show's cues no longer answers to that name.** Only a kind cue's
  voices had it taken off, so an anchor to the cue could find the piece.

- **`play` from a second loaded copy of blits, of the same release, places its cues as the mix's own `play` does.** A named cue
  of several layers answered its `in` as if it had no fade in, and a cue anchored with a `length` had its end move with its
  target after it had started.

- **A cue into a span still held to its anchor is fitted as if the span had yet to run.** Where the span's owner had moved on past where
  the span waited, the fit counted time the span had not played, and could start the cue late or shorten it.

- **An arc's enter raised back to its held pose shows the pose it had there.** Where a fade had let it play on and its `rate` changed past
  that point, the pose was read off the new rate, until the clock ran back. A `probe` before the next sync is right too.

- **A child anchored by its fade in starts that fade its full length before the mark, across a change to its owner's clock.** A `rate`,
  `ramp` or `seek` of the owner between the two, or after the mark, had the fade's start read off the owner's clock as it runs now.
- **On lanes, a role's member outside its `around` bound holds the role's place only once its subject has started.** One whose
  `stagger` had yet to let the subject in put the role at its own place in the order, so rotations cued between the role's members
  composed the other way round than with lanes off.

- **A `last` channel a patch's `writes` names twice crosses the mix's `band` in both places on lanes.** Only the first was switched
  off, so the value came back at a weight inside the band once the subject left its lane.

- **A role on an `ink()` channel sums the signed coverage of the first color written into it on lanes.** A negative coverage was
  dropped there with its color, so the pose changed as its subject moved onto lanes.

- **A `last` channel's own `copy` makes the arrays a pose holds on lanes too.** `color(last())` with a `copy` that freezes or registers
  what it makes gave a plain, writable array the `copy` never saw once its subject moved onto lanes.

- **A role on a `vec` holding an ordered blend mode blends its members' colors before clipping them.** In `vec([angle(), color(hardLight())])`
  each member after the first was blended with a color already clipped to sRGB, so a role of three or more gave another color on lanes than
  off, and beside a plain number a clipped one on both. The colors of such a role change where a blend leaves sRGB.

- **A `pull` a patch makes inside a read of one of its subjects compares nothing with rest on lanes, as off them.** A row served by a
  warm lane still ran the channels' `equals`, so an `equals` that throws broke that pull only when the lane was warm.

- **A `pull` that throws partway is remembered for the rows it wrote before the throw.** The first voice cued `from: 'current'`
  after one took those subjects from the pull before it, at no speed or the speed they had then, though the host already held the newer numbers.

- **A `pull` is remembered only for the channels it wrote, whichever path served the row.** A voice cued `from: 'current'` could leave
  from a value the host was never given: under `retargets: true`, or from the second such voice on, a row read off lanes was kept
  whole, so a channel the `pull` left out started from that frame, and a `pull` with no columns hid the last one that wrote a number.

- **A `pull` starts a motion, and calls a function `ms`, `bounds` or easing for a retarget, only as it reads that subject's row, with lanes
  on as off.** Lanes did both for every row before writing the first, so an earlier row's patch could `read` a spring not started yet, and
  a `ms` that threw for one subject left the rows before it unwritten. A pull that then threw could undo a motion its own `from` had read.

- **A `velocity` callback, and a weight read outside a frame, see an object two `keep` entries share as one object.** Each entry was
  copied by itself for the read, so a change made through one was missed through the other, and the velocity came out of the old value.

- **A copy of the setting a blend's selector is given, as `{ ...setting }` makes, holds its `dt`.** It was undefined in the copy, so a
  selector that passed the copy on to a smoothing step got NaN.

- **A `replaces` cue refuses a change to the mix from a callback it reads the old voice's velocity through.** A donor's `velocity`
  could call `mix.cue` there, and that voice stayed in the mix even where the replacement was then refused.

- **A `replaces` cue takes the starting velocity of a voice cued in the same moment under an owner.** It took none, though it takes
  that of one no owner holds, so the subject lost its speed at the handoff.

- **A `replaces` cue is refused where another voice that replaces plays the same motion patch on its subject and either took a
  velocity there.** The later cue wrote over what the earlier had taken, so a voice started without the speed of the one it replaced.
  Two parts of one arc did this as two cues did. Give each a patch of its own.

- **A retarget under a function easing that leaves 0 vertically by a little stays unbent.** One such as `0.01 * Math.sqrt(u) + 0.99 * u` was
  taken to start at a slope of a few hundred, and the bend to match it threw the value thousands of units the wrong way.

- **A function easing's slope is read on the side the clock runs on to, and a jump in it adds nothing.** At a corner a `read` of a tween
  or a remapped voice gave the average of both sides, whichever way it ran, and beside a jump a speed thousands of times too high. A
  function easing now reads as the `linear` or `steps` easing of the same shape does.

- **A tween read at exactly its end while its clock runs back gives the speed it leaves there with.** It read 0, so a `read` at a
  backward tween's start, and a `replaces` cued then, took no velocity from it.

- **A child placed on a step of its owner's `remap` starts where `marks` says it does.** Under `{ steps: 3 }` the time given for a step
  could round to just before it, when the child's clock had yet to take it.

- **`sourceAt` before the start gives the window's first frame, for one pass or a set number of them.** It gave a time near the end of the
  window, as if the playhead had come round. With `loop: true` it still reads the pass before, as a voice cued backward does.

- **A child does not start on a step its owner's `remap` is running back off.** The step's speed of 0 was taken for the clock standing
  still, so the child played for a moment from a time its owner was already leaving.

- **A `replaces` cue takes the speed of a tween cued in the same moment, and of any motion cued then with a `seek`.** Read before its first
  frame, a tween gave 0 and a sought motion the speed of its start, where a probe in between gave the right one.

- **A projection past a recorded `replaces` cue hands on the speed the replaced motion has after its own recorded retargets.** It read
  the replaced motion as if none had been made, so the replacement set off at another speed than in play.

- **A function patch running back gives the speed of the side it leaves an edge by.** At its own end under a `remap` or `freeze: 'after'` it
  read 0, at a loop's seam its `velocity` was asked at the start of a pass where the clock goes into the end of the one before, and
  back at its start, held on its first frame, it still read as moving. A `replaces` cued there takes the right speed too.

- **A `read` of a function patch gives its callbacks a copy of the subject's `state`.** An `at` that fills an array it keeps in its state wrote
  the pose of the time read into the pose on screen. The copy is the patch's own `clone` where it has one, and is made only if a
  callback asks for `state`.

- **`mix.velocity` with no `channel` goes by the voices that lend at this frame.** A voice of the tag still waiting to start on another
  channel, inside its stagger, or faded out of the subject made it throw for a channel, though only one voice had a velocity to give.

- **A retarget, set or push the tape makes again keeps the `ms` and `bounds` it was given in play.** Both callbacks were asked again on
  a seek back and forward, and by `project`, so a tween whose length had since changed showed another pose at the same time.

- **A seek back to before a mix woke puts a retarget, set or push made in that sleep back to waiting for the wake.** On a voice whose
  clock stood still the set showed at once, where `project` of the same frame showed none. A seek on from there lands it where play
  did, and a new sync wakes it then.

- **A motion keeps its earlier stretches for history where its `ms`, `bounds` or easing reads another mix.** The read inside left word that
  no history was kept, so the change landing around it wrote over the stretch before, and a `read` or `project` of an earlier time
  gave the new one.

- **A solved spring lands the first time it is still.** `solveSpring`'s `landsIn` and `at` stepped by a millisecond near the end, so a stiff, lightly damped spring, within `settle` for less than that on each swing, landed a swing or more late.

- **A reflecting glide read as it meets a wall has turned back from it.** A `glide` with `edge: { reflect }` could be at a wall still moving into it, by a rounding in how many walls it had met, and a push that took its velocity there set off the wrong way.

- **An undamped spring still at one moment of its swing lands there.** Where its distance and speed come within `settle` together at a single phase, or several axes do, `solveSpring`'s `landsIn` could round past it and answer Infinity.

- A voice eased by a Bézier that stands still partway, such as `bezier: [1, 0, 0, 1]`, stays on the CPU, with a reason
  saying so. Rounding its progress to f32 moved it as far as 0.002 near its middle on the GPU.

- A `linear` easing with a plateau whose ends round to one f32 folds on the GPU. It was kept on the CPU as a changed
  curve, though its outputs agree.

- On the GPU, a folded additive pose held in a role opposite a color no longer turns to it the other way round. The
  check that keeps such a pair on the CPU read the pose as having no color.

- Two opposite angles held in one role at weights a hair apart, such as 0.5 and 0.50000001, turn on the GPU as on the
  CPU. f32 took the two weights as equal, and the angle came out half a turn away. Their channel now stays on the CPU,
  with a reason saying so.

- The GPU engine lets go of a large stagger’s staged buffer once its voice is over, where a seek back and a new call
  left the cue behind, or the voice ended while every channel was on the CPU. It was kept until the subject list
  changed.

- The GPU engine’s development check names a runner that disagrees with its patch’s JS only where the runner’s voice
  alone gave the value, at full weight. Two errors that canceled, or one at a tiny weight, passed the check for good,
  and a right runner folded beside a wrong one was named too. A mismatch several voices share is now reported as one
  of theirs.

- The GPU engine’s development check confirms a wrong shader on a paused mix once a seek moves its voice, and no
  longer blames a right one held at rate 0 on a jump while the mix runs. It went by the mix’s time, not by where the
  voice was.

- A voice at weight 0 with a stagger over no named list ends on the GPU when it does on the CPU. The GPU met its
  subjects without moving its end by their delays, so raising the weight late could find it gone. Its channels now
  stay on the CPU, with a reason saying so.

- A voice sought back before its cue and played again asks its `target` afresh, on the GPU and the CPU. It could take
  the answer the GPU engine kept from before the seek, even after the engine closed or its device was lost.

- A subject the CPU met decides the GPU engine’s answers for it, wherever it was met. A probe made inside `target` or
  `stagger`, or while the subject was off the list, gave the CPU one answer and the GPU folded by another.

- A seek back over a drop restores what a voice’s `target` said of the subject before it, where only the GPU folded
  the voice. The answer given after the drop was kept, so a subject the voice had reached could be missing.

- Closing a GPU engine from inside a callback it called, such as a spring’s `from`, a retarget’s `ms` or a shader’s
  `at`, leaves nothing behind. The fold under way went on to dispatch, make buffers, or attach a watch to the patch
  after the close.

## 3.1.1

### Fixed

- **A span's child whose `earliest` follows a sibling that freezes waits for it, as it did in 3.0.0.** In 3.1.0 the sibling
  ended where the span did, so the fit placed the child at the span's own end, found it over budget, and could skip the sibling to its
  last frame at once. A fit now reads an `earliest` with no mark cut by the span it is fitting or one over it.

- **`marks` lists the `out` and `end` of a cue no anchor has placed from when its fade is set.** They came only once it had left, as
  one mark at one time, so `project` read past where a cue anchored to them starts and left that cue out. An anchor on its `out` now
  answers where the fade begins, as for a cue with a known start.

- **A projection answers for a dropped subject as it would have without the drop.** One first asked about the subject after the drop met it
  afresh: a retargeted glide read 0, and a stepped patch its first state, though a projection is valid until the next sync or cue.
  A drop now has each projection made since then answer for that subject first, so a patch they read may be called in the drop.
  What such a call throws, the projection's `probe` and `assess` throw.

- **A cue whose anchor moves a child of another span is refused whole when that span's `fit` throws.** The voice stayed in the mix with no
  handle to it, missing from the tape. Every fit the cue's placing asks is now asked before the mix takes it.

- **A span's child waiting on an anchored `earliest` is placed by the next sync after its span's `fit` throws.** The answer was marked
  as seen before the fit had given a plan, so no later sync asked again, and the child never started.

- **A dropped mix's `marks` answers for just the announced marks it heard before the drop.** A mark announced after the drop, or one the
  mix still had, made it throw a `HistoryMiss` once the running mixes let go of it, and one announced in the frame of the drop was
  listed after a `prepare`. One let go of before the drop still throws until it is prepared, and is found after a seek puts it back.

- **A seek to the frame a mix was dropped in takes back what was announced after the drop.** The tape announces it again, so each such
  mark was listed twice, and the mix dropped again listed it too.

- **A debugger's marks are placed by the clocks `prepare` loaded.** One announced behind the clocks memory still had was read by the
  oldest of those even after a `prepare`, so `Watched.marks` put it at the wrong mix time, or left it out of its window.

- **`marks` and a booker leave out a voice's marks that a clock running back moves away from.** Under a `rate` below 0 they were listed
  as if the clock still ran forward, so a start the mix would not reach was booked, and marks already played were booked again. One
  already played is listed when it was played.

## 3.1.0

A minor that holds breaking changes, against the rule above (2026-12-24): read **Breaking** before upgrading.

### Breaking

- **`Patch.writes` lists a channel named by a number as its string too.** For a channel `0`, `keys`, `wave`, and a `patch` that takes
  its writes from its `kit` list `'0'`, but the type said `0`, so `patch.writes.includes(0)` compiled and was false. The type is
  now `keyof O` or its string form, and `patch` takes either in `writes`. A channel named by a string is typed as before.

- **A `wave`'s `depth` takes only a channel that can hold any number.** It took a channel typed `0 | 1`, which the wave then set
  to 0.5 or -1, and where no channel held a number it took a depth for any, writing a number to a string channel. Both are
  now type errors.

- **`Patch.wave` is read-only, and frozen on a patch `wave` made.** After `patch.wave.depth.x = 5` the patch still played its old
  depth, while a copy of it played the new one. Such a write now throws. Copy the patch with a `wave` of its own to change it,
  as `{ ...patch, wave: { ...patch.wave, depth: { x: 5 } } }`; the options object given to `wave` is left alone.

- **`trace.of` takes no channel typed only `null` or `undefined`.** `NumberChannel` let one through, and its run was NaN at every
  point. It is now a type error.

- **`Cloned` types a function as itself, and a field holding one as possibly absent.** A watched pose keeps the functions a channel or a
  record holds, but its type left them out, so a debugger could not read them. A class's methods, which the copy does lose, are now
  typed as possibly absent too.

- **A `wave`'s `depth` takes no symbol channel.** The types let one through, and the wave then left it out of its `writes` and its
  delta without a word. It is now a type error, and `wave`, or `cue` for a copy, throws.
- **`overlay()`, `softLight()`, `hardLight()`, `difference()`, and the other ordered blend modes return an
  `OrderedRule`, not a `Channel<number>`.** `color()` and `ink()` take it as before.
  A number has no base to lay a layer over, yet `kit({ x: overlay() })` passed the type check, and `kit()` and `mix()` took it:
  nothing threw until the first cue that wrote it. It is now a type error, and where the types are bypassed `kit()` and
  `mix()` throw. Type a variable that holds one as `OrderedRule`.

- **A mix or transport keeps its `history` options as they were given, and `Transport.history` is read-only.** Changing the
  object given, or writing through `transport.history`, was half taken: a new `store` was reported but never paged to, and
  one added later had marks looked for as if it held them. A write through `transport.history` now throws, and a change to the host's
  own object does nothing. Make the mix or transport again to change its history.

### Added

- `sampler` reads a `Ramp`, values placed along a line, blending between them with a function you pass. A `RampStop` may
  leave its place out, which `placeStops` fills as CSS fills a color stop's, and may ease the way into it. Places out of
  order are sorted, where CSS moves a stop up to the one before it. Where stops share a place the last wins there, as in
  CSS gradients, where `keys` answers the first.

- The main entry exports `Ease`, an easing as data, which `./show` already did.

- `Probed.role` names the role a watched probe asked for alone, and `Probed.order` and `Pulled.order` number a frame's
  reads together, so a debugger can tell a side read from the pose and which read came last.

- `Watched.sampledAt` answers the time the mix samples at when its clock reads a given mix time, by the grid in force
  then.

- `Watched.marks` lists the marks between two mix times, each with its mix time, on every stretch of the host's clock
  that reads them. It leaves out an announced mark only a history store has, where `Mix.marks` throws a `HistoryMiss`,
  and one ahead that the clock as it now runs never gets to.

- `Pulled.arrays` says which channels of a watched pull hold an array in a pose, so a debugger can tell an array of one
  number from a number.

### Fixed

- **A `pull` that throws keeps only the motion changes its reads reached.** In the row that threw, and in one a nested `pull` or `probe` threw
  on, a motion cued after the voice that threw stayed started, or its due retarget stayed made, though nothing had read it. It is now as with
  `lanes: false`.

- **A seek lets go of the values it makes probes forget.** Those that are not numbers stayed with each subject until it was next read or
  dropped.

- **A `pull` of no subjects, or of no channel with a width, leaves what a retarget from `'current'` starts from alone.** It took the place of
  the last pull that read a value, and the one before it lost its frame, and with it the speed.

- **A `pull` that throws over a column keeps no pose for that row.** A retarget from `'current'` started from it, though the host had never been
  given it.

- **`pull` reads the subjects it was handed, whatever a patch does to the array meanwhile.** One that took a subject out made `pull` read
  `undefined` in its place, and one that put another there had that one read.

- **A watcher that stops and subscribes another in its callback has no frame delivered twice.** Where it was the last one, a read it made then
  recorded the same frame again for the new watcher.

- **A fold can no longer write into a patch's shared memory inside a record or an array.** A view over a `SharedArrayBuffer` nested in a
  channel's value was still the patch's own bytes, though one that was the value itself was copied.

- **A watched pose leaves out symbol-keyed fields, as `structuredClone` does.** The snapshot kept them on plain objects and arrays.

- **An undamped spring over many axes finds its landing without running out of memory.** Where an axis's two settling windows met at one phase,
  each further axis doubled the windows kept, so 32 axes swinging alike hung.

- **An undamped `solveSpring` released at its goal reads as that goal at `Infinity`.** It wrote NaN for the value and the velocity.

- **A `blend`'s read moves whole when `pull` gives a subject a new number.** The selector's input revision stayed behind, so the moved read could
  be made again, or an answer from before an input changed taken as current.

- **A function used as a subject is let go once the host drops it.** Motion patches and lanes held each one, and its run, for good.

- **A patch whose `writes` names a channel by a number is found by it.** With `writes: [0]`, `describe()` left the channel out of the voice's
  `writes`, and an anchor to `{ writes: '0' }` missed the voice, playing or departed.

- **A voice cued with an empty `anchor` is placed as one with none.** `anchor: {}`, or one whose sides are all undefined, made `describe()` report
  a placement, kept the voice from `replaces`, and turned off what the engine skips only for a voice no anchor places.

- **An `arc` whose part `replaces` a voice whose `velocity` or `target` throws leaves no arc playing, and the replaced voice plays on.** The
  arc's owner and the parts cued before the throw stayed in the mix with no handle to stop them. A single cue that throws there leaves
  the voices it would replace untouched too.

- With no active, an arc's enter given a `duration` shorter than its patch holds the pose it has at that `duration` until the exit. It
  played the rest of the patch through the hold.

- `marks` lists nothing of a voice after an owner takes it out: with an owner fading, set to fade, or a span or an arc about to end, the
  voice's marks past that are left out, and its `out` and `end` are no later. They were listed, and anchors placed by them, as if
  the voice would play on, while `book` already stopped there.

- Fading an arc as one part blends into the next starts from the pose it shows, and the blend plays on under the fade. It cut to one of the
  two at full weight. An exit that had begun to blend in now plays on through a fade, as one past its boundary did.

- With no history, a fade of an arc given a time before the part then playing had left fades the part that is playing. It could go silent at
  once.

- Releasing an arc whose clock stands still or runs back ends its hold at the release. Its `coast`, `out` and `end`, and the start of its
  exit, were dated when the clock first read that time, before the release was made, and one running back never left.

- The end of an arc's part goes by whether motion is reduced as its blend is played. A setting turned on or off since the last sync did not
  move an `end` still ahead until the next one, and one turned on later moved an `end` already past, dropping marks the part had reached.

- An arc leaves where its clock first runs on to its end or back to its start, at any frame rate. One that dipped back through its start
  between two frames, or whose ramp stopped there, played again or never left. One whose own clock took it out before a fade ended settled
  `played` false. With no history, its enter came back after a turn past it that no frame landed on.

- An arc's marks go by that same time before it comes. An arc turning back listed an `in` or an `out` later than its `end`, and one whose ramp
  had yet to turn it back listed no `end`.

- `marks` keeps a mark placed inside a voice once the voice has played past it, though its clock or its owner's then turns back. The turn
  took every such mark off the list, even those already reached.

- `marks` lists the `out` and `end` of a cue canceled while its anchor had yet to place it, as it does for one canceled before a known
  start. It listed neither, and a cue placed after its `end` never started.
- A trace refused for its size says it reads at most 1000000 times, not points: a run may hold more points than that, as a jump
  puts two or three at one time. `TraceOptions.grid` now says in one place what a run reads, whatever grids are on.

- `Watched.history.added` is true for a transport given the registry's history by another copy of blits on the page. Each copy
  knew only the transports it had made.

- `Hold.setGrid` takes a mix of any subject and pose type. It took only a `Mix<unknown, unknown>`, so the host's own typed mix
  needed a cast.

- `Cloned` types the copy of a `Float16Array`, or any typed array newer than the package knows, as that array. It was `never`, so a
  watcher could not read it.
- A seek back under `maxDt` runs the steps play ran where the state is put back from a copy older than `history.ms`. The frames those
  steps were capped by had been forgotten, so the seek ran a different set and the state came out different.

- A voice sought again and again while the mix is paused no longer has its history of sent events grow for as long as the pause
  lasts. It grew where the pause stood off the `grid`, and where frames were made at one host time.

- A seek back to a frame in a `grid` cell longer than `history.ms` finds how many of its steps had sent. The count was let go of while
  the frame was still held, so which events to send again was judged by their timestamps.

- `checkPatch` no longer reports two `SharedArrayBuffer`s as one when a worker happens to store the value it is probing with.

- `checkPatch` refuses a `clone` that copies a view on a `SharedArrayBuffer` onto an ordinary buffer, where `Atomics.wait` on it throws.

- `checkPatch` refuses a `clone` that shares a frozen callback and copies an object the callback also holds. The state held one object in two
  places, and the copy held two.

- `checkPatch` takes a `clone` that copies a callback along with the data it carries, such as a `count`. It refused a clone that shared
  such a callback and one that copied it, so no `clone` could pass. The copy must read the same: source, name, length, and
  `prototype`.

- `checkPatch` keeps what a callback carried when a sample or a landing was read. A patch that changed a callback's data later changed
  the earlier samples too, so a replay that differed went unreported.

- `checkPatch` no longer reports a subject as changed when a patch changes a static on a class the subject names, or replaces a method on
  one of its callbacks. Those are code, not the subject's data.

- `cue` and `checkPatch` hold the mix to the kit in a copied `wave`'s own options as well as the copy's `kit`. A copy that changed one of
  them was let into a mix it did not fit, and swung a `mul` channel around 0.

- `patch`, `keys`, and `wave` copy the `kit` they are given. After a host replaced a channel in that object, `cue` checked the mix
  against the new one: a wave built to swing around a `sum` channel's 0 was let into a mix where the channel was `mul`. A channel
  the object only inherits is refused, as `kit` refuses it.

- `wave`, or `cue` for a copy, refuses a depth its map only inherits, such as a getter on a class. It was left out without a word, so
  the wave did nothing.

- A copy of a `wave` with a `wave` of its own is refused, when cued or called, for a `phase` outside 0 to 1 or a `cycles` or depth
  that isn't finite, as `wave` refuses them. The copy played a phase of 1.25 as 0.25, and a depth of NaN as NaN.

- Keys retargeted with a function for an `ease` leave at the speed the subject had however steeply the function starts, as with the same
  curve written as `linear`. A start slope over 1000 was taken for a jump, and the keys set off at their own speed.

- A `read` at a given time before a subject's first probe hands a function patch the weight a probe would: the voice's own, its signal's,
  its fades' and its owners'. It handed 0, so a patch reading `setting.weight` gave another value before the probe than after.

- `replaces` takes the starting velocity of a function patch cued in the same moment, before any frame has played it, as it does a
  motion's. It started from a standstill.

- A subject past the end of a remapped function patch lends no velocity while a later subject's stagger keeps the voice playing. Its
  value stood still there, but `read`, `mix.velocity` and `replaces` still gave the speed it ended at.

- A `read` of a function patch keeps the value its `at` gave where its `velocity` writes into the same array. It read back the velocity
  as the value.

- A velocity read near a corner or a jump of a `linear` easing is the speed of the line the clock is on. It was averaged over a stretch either
  side: a tween, a remapped function patch or a child under a remapped owner standing still just before a jump read as moving, a
  tween by up to 500,000 units a second.

- At the edge of an owner's pass, its children's clock runs as fast as the curve takes it on from there. It ran at the pass's average
  speed, so a child under a `steps` owner lent `replaces` and `mix.velocity` a speed at the very start, where its clock stands still.

- A time read off an owner's remapped clock finds its way back to where it was read, running backward too, however the window rounds. On a
  `steps` or flat curve over a window such as `[100, 101]`, a child's mark could be dated a whole step late.

- A `wave` read as a plain callback writes a channel named `__proto__`, as `keys` does. Its `writes` listed the channel, but the
  delta left it out.

- An owner's remap takes a `linear` easing that only turns back where its children never read it: at a stop outside 0..1, or at one
  between two others at the same input. It was refused.

- A `steps` easing takes each step at its own edge, on the CPU and the GPU. `{ steps: 22 }` read at 15/22 was still on the step before,
  since 15/22 × 22 rounds to just under 15.
- **A `blend` or an `arc` whose `stagger` throws, or a `blend` whose span's fit does, leaves none of its voices playing.** Those cued before the
  throw stayed in the mix with no handle to stop them. The fit of a span is asked once about a whole blend, no longer about its first members alone.

- An arc whose part has bad `axes` is refused before its owner is cued.

- An owner that leaves with its last child is let go of in the frame they leave. A mix not synced again held both, with their patches'
  state.

- A voice sought past the end of its passes, or back past its start, and then ramped or given a rate ends at the next sync. It stayed `live` for
  good, showing nothing, and its `played` never settled.

- A projection across a cue a seek back went before gives its voice the `stagger` answers the mix gave the first time, as the replay does. It
  asked `stagger` again.

- **A cue is refused where its motion patch still plays on another mix's channel with different turns or motion space**, read yet
  or not. Before the first read it was taken, and an angle channel turned the other mix's tween the short way round. Give each mix a patch of its own.

- A motion patch cued on a channel with no rest value, as `last()` has none, no longer keeps the turns or space of a channel it was cued on before.
  A tween from 350 to 10 went through 360.

- A patch that `reads` a field of a primitive host, such as a string's `length`, can be cued. It was refused as if the host lacked it.

- A `replaces` cue at time 0 under a backward owner cued in the same frame is taken, as it starts there. It threw that the voice does not
  start at its cue.

- **A voice lets go of what it kept for the subjects met during a `stagger` as each one's delay passes**, even where another's never
  will, as under a ramp to a stop. Dropping that other one left the rest kept too.

- An object subject met during a `stagger` and then forgotten by the host is collected, with its patch's `state`, while the mix is paused or the
  voice has yet to start. Each stayed until the clock moved on.

- A paused mix with history no longer keeps every subject a staggered motion met and dropped while it stood still. It keeps those a
  seek can still land between the meeting and the drop of.

- **`drop` and a subject's fade finish where `keyOf` no longer knows the subject.** The mix asks `keyOf` once for each subject and keeps
  the answer. It asked again as it let go, so one that threw left the drop half made, and a new id left the old key behind.

- **A subject met by a read inside `target`, `stagger`, `keyOf` or a patch's `state` is met once**, with the delay that meeting used.
  From `keyOf` it was counted twice, so a fade at rest never ended; `state` ran again; and history kept the other read's delay.

- A first read that throws out of a host's callback after a seek back leaves the recorded `stagger` answer for the next read. That one
  asked `stagger` again, and could be given another delay.
- A role whose voices weigh a `vec`'s axes apart (`axes`) clips an ordered blend mode's member to sRGB once, after its
  last voice, as every other role does. It clipped after each one, so the color depended on their order.

- A role on an ordered blend mode lays one layer for all its members when its first or only member holds a
  stack of several, as `StackOptions.layers` says it does. That member's layers each took one, so with
  `difference({ layers: 2 })` a voice beside the role was left off.

- The `lerp` of a color blend mode gives back a key exactly at `u = 0` and `u = 1`: a stack with every layer it
  holds, a folded `add()` layer with its headroom, and a color with its own coverage. A stack came back as its
  layers' average, and beside a bright `add()` layer a half-covered color came back opaque. As before, a
  stack becomes one layer once the travel starts.

- A folded `ink()` pose reused as a layer or a key of a blend mode keeps the chroma it shows. It took the
  shorter average of its hues, so a red and blue mix came back duller than `toHex` drew it.

- `colorMode()` and `hue()` over black, and `luminosity()` with a black layer, give exact black, and with white
  exact white. A trace of the color's chroma was left on them, which a white `colorDodge()` laid next
  raised to a full axis.

- A saturated color laid by `color()`, `colorMode()`, `luminosity()`, `hue()`, or `saturation()` keeps its full
  red, green, and blue axes for the pose laid over it next, in `layHex` and in `OVER_WGSL`. Each came back
  a rounding short of 1, so black `hardMix()` over pure blue gave black.

- `min` and `norm` keep the `bounds` they were made with. Changing the array given moved the clamp while `min` went on
  fading toward its old top. They also refuse bounds that hold no range, as `sum` does.

- A `stagger` answer kept for replay stays with the branch of the tape it was given on. After `tape.switchBranch`, a call
  that started another branch could take the future just left's answers, `project` read them, and so did a probe before
  the first replayed call. A forward seek that threw kept the exchange it had begun, so a branch lost its answers.
  Answers given before two branches parted now serve both.

- `project` reads a fade that came to rest on each mix of a shared transport before that mix's own late call in a paused
  frame. Only the mix with the frame's first late call had its read, so another mix's subject showed its voice again
  where the live mix had let it go.

- A frame played again by a seek, a `project`, or a sync after a seek back moves the mixes its own sync moved. An
  anchor could be placed against a start another mix on the transport had yet to move, a mix with a `grid` moved and
  asked `reduce` again between its samples, and a cue landed by a second sync at one timestamp was still waiting when
  the calls after it were made again.

- An `onSeek` or `onWake` listener unsubscribed by an earlier listener of the same seek or wake is no longer called for
  it. It ran once more, on whatever its owner had just torn down.

- A cancel or a seek made while `book`'s outside clock still reads exactly a booking's time cancels it. One due at the time of the sync that
  took it counted as played at once, so its `cancel` was never called and its sound played on.

- `prepare({ frame })` loads nothing for a frame still in memory that shares its mix time with one the store has, as when paused. It went
  to the store, so a store that failed rejected it.

- `describe` gives a show cue anchored at its start with a `length` as `OutlineVoice.endLength`, and leaves `end` out of its `anchor`. It
  gave an `end` that follows the cue's target, which the engine stops doing once the cue plays, so a graph drew the wrong end.

- `describe` lists a voice's `start` in its `anchor` where only its end is anchored. It left the start out, so the voice read as placed
  by its end alone.

- A show played under an owner that freezes keeps its cues' last frames, as `KindCue.length` says. Only a `freeze` given to `play` itself
  was looked at, so a cue with a `length` ended there under one its show's owner took from another.

- A bare name in a show cue's anchor follows the cue of that name, even where a kind gave another cue's voice the same name. It
  followed whichever of the two was cued last.

- An anchor no longer follows a mark announced by a mix that has since been dropped, as `Transport.marks` no longer lists it. A voice
  placed on it before the drop keeps its time, and a seek back to before the drop has the mark answer again.

- A `ticker` given `raf` without `now` goes by the frames' own timestamps alone. It slept toward a `grid` boundary by
  `performance.now()`, another clock, so it could wait in real time for a frame already there. Give `now` too to have it sleep.

- Taking a `hold` on a `ticker` no longer has `after` called on a frame that shows nothing new, as `Ticker.hold` says. It counted as a `wake`.

- A `ticker` calls `after` by what the mixes left need once one that needed every frame is removed. An inert mix added after it, or one
  between the cells of its `grid`, had `after` called on a frame that showed nothing new, and the last change of another could
  go undrawn.

- An `after` callback unsubscribed from a `ticker` during a frame no longer runs in that frame. One that tore down a view had the
  view's own callback called once more after it.
- **A hit of a voice running back and then forward is booked as its next forward crossing comes within `ahead`**, and once. It could be
  booked early, or missed where the voice began or was sought on its way back.

- **A `take` that changes the mix has the items after it handed over at their new times**, or left for later where they no longer
  fall within `ahead`. They were handed over at the old times.

- A hit the outside clock played before its voice started is not taken again when that start moves.

- **A voice's mark the outside clock played before the mix got there is not taken again when it moves later**, by a slowdown of
  its voice or an owner. It was, once host time passed the mark's old time. A seek that has the voice reach it again does take it
  again, in the booking window too.

- A booker lets go of a played mark once its voice leaves. It kept one for good where the voice was cut short before the mark.

- A mark taken again late has the time it moved to. One that had moved by 1 ms or less kept its old `timestamp` and `lateBy`.

- A booker goes by the outside clock's own reading when host time starts again. It took the step back for time gone by, and
  could move a booking the wrong way.

- A sync that threw while a mix running back was held, made again, counts its host time once. A start given in host time could
  land early.

- A start given in host time lands in the sync that first holds a mix running back at the start of its history, where that sync
  reaches it. It landed one sync later.

- A mix that takes itself off a `ticker`, or closes it, from its own `next` leaves the others running. The mix after it was
  skipped, and the ticker could sleep while that one still needed frames.

- A `ticker.wake()` made while a mix syncs has `after` run on the frame it asks for. That frame could sync and skip it.

- A `ticker` whose `caf` throws is still stopped by `stop`, and `close` lets go of every mix. The frame it had asked for ran on
  and asked for more.

- A transport with no `history` and no mix reads the `grid` in force at the time it runs or seeks back to. It read the last one set, or
  the one before it, by whether a sync had come between.

- `Transport.next` leaves out a mix at rest while another moves, so one with no `grid` no longer keeps a `ticker` running every frame
  between the cells of the mix that moves.

- `Transport.next` with no mix on the transport goes by its own `grid` and rate. It answered the timestamp it was given, even
  paused, so a `ticker` ran every frame. Before the first sync, `next` on a grid answers the timestamp it is given, as that sync
  is what the mix waits for.

- `next` answers no later than the next recorded call plays again after a seek back, so a `ticker` wakes for a grid or rate change, or a cue,
  inside a cell. It went by the settings already made, and slept past one the tape was about to make.

- A mix's `grid` set after a seek back stands over one recorded later on its transport until a seek, or until the mix plays past the last
  recorded call, as `Mix.grid` says. The recorded one took over as soon as it played, and a projection past it threw.

- A seek back that restores a dropped mix restores the `grid` recorded for it. It came back on one set after an earlier seek back, which
  a seek ends.

- Grids set on a transport and a mix on it after a seek back all stand once the mixes play past the last recorded call. Turning a
  mix's off and then the transport's on lost the transport's.

- A `grid` set while the mix runs back starts at the time it was written, however the mix gets there. Turned round or paused before that
  time, the mix took it at once.
- A `grid` set after a call has cut off the recorded ones stands. One set earlier, over those recorded calls, took its place at the next sync.

- A transport's `grid` set after a seek back wakes every mix on it, even where an `onWake` listener drops one. The mix after
  the dropped one was skipped, so a sleeping loop kept its old pose.

- Writing `grid` the value it already has starts its cells at the clock's time, as any other write does. It did nothing, so the
  mix kept sampling from the old cells.

- A mix on a shared transport keeps a `grid` it asks for that equals the transport's, so turning the transport's off leaves the
  mix on its own. It was forgotten, and the mix then sampled every frame. As that mix has now set one for itself, giving
  the transport a different grid throws, as it did for any other mix with its own.

- A `grid` cell begins where `next` says it does, on a grid of any size. One of a month began about 2.6 ms early, and on one
  of a thousandth of a millisecond late in a long run, `next` answered the same edge again and `trace` threw its point limit.

- `Mix.timing` answers with the placement the next sync will make: a voice anchored to a mark, or a span's child whose
  `earliest` is, moves as soon as a call moves what it follows, through a chain of anchors and other mixes on the transport,
  and a start given in host time moves with the mix's rate. It gave the start, `out` or `end` the last sync had placed.

- `Mix.timing` of a child whose owner reaches its start just as a ramp turns it back, or runs back over a stretch its `remap`
  holds there, says when it shows, as the mix starts it there. It said `never`.

- `Mix.timing` of a child under an owner running back over a stretch its `remap` holds keeps the child's start, and a rate or
  seek written there, in force until the owner leaves the stretch. They ended as it reached it, so `shows` ended early or
  ran on a clock the child had already gone back from.

- `Mix.timing`'s `shows` ends with a voice's last pass where a fade begins after it, over the frame a freeze holds. It ran to
  the end of the fade.

- `Mix.timing`'s `shows` ends where the subjects asked about have faded out of the voice, and `subjects` keeps one that has.
  A `fade({ subject })` was ignored while it ran, and once over the subject was left out as if it never showed.

- `Mix.timing` with `{ loop }` keeps a fade the host set, on the voice or an owner of it, once the voice's own passes run out
  during that fade. It dropped the fade then, and said the voice showed to the end of the passes asked about.

- `Mix.timing` with `{ loop }` of a voice a ramp turns back before its owner opens looks for its end in the passes asked
  about. It looked in the voice's own, so a longer loop still in its passes could read `never`.

- `Mix.timing` with `{ loop }` of a voice cued backward still starts it at the end of the passes asked about once its handle
  is written to as it plays. A weight, a fade or a rate left it at the end of its own passes.

- `Mix.timing` of a voice that has left keeps the `rate` and `pass` it left at when the mix's own rate changes after. It
  multiplied in the mix's rate now.
- **Springs and glides far from their goals move on the GPU from their first moment as on the CPU.** A place was worked out from
  the goal's side alone, so the first millisecond or so of a long move was rounded to the goal's f32 steps.

- **A `glide` or `spring` on the GPU settles, and meets its bounds, when the CPU's does.** Far from 0, or released a hair past
  `settle`, it could jump to its goal at release, and one axis stopped just short of its edge could settle the others.

- **Two `keys` voices of one role holding angles or `ink` hues almost exactly opposite each other blend on the CPU**, with a
  reason, where f32 rounding would take them the other way round the wheel. They could show half a turn off.

- A `linear` easing with a steep ramp between two inputs so close that f32 bends it stays on the CPU, with a reason. Only
  inputs that round to the same f32 did.

- A Bézier easing flat partway, such as `bezier: [1, 0, 0, 1]` near its middle, eases on the GPU as on the CPU. It could
  be off by a few thousandths there.

- `hardMix` laid by `OVER_WGSL` gives white where layer and base add up to exactly 1, such as 0.9 over 0.1. It gave black.

- **A folded `add`, `screen`, `multiply`, `lighten` or `darken` color laid on an ordered blend, such as `hardMix`, has an axis a
  hair from 0 or 1 set on it on the GPU**, as on the CPU. A `hardMix` of a white made that way was black over black.

- A shader's `lag` is its subject's stagger while the voice is held before its start or after its end, as `at` is given it.
  It changed every frame there.

- Two `shaderPatch`es whose helpers give an `override` the same `@id` can play at once. The shader failed to compile.
  The `@id` is dropped, since blits sets no override by it.

- A `shaderPatch` body can name a local `f32` and still read a table with it. The shader failed to compile.

- **In a `shaderPatch`, a copy of `subject` or `out` has the fields and channels it was declared with**, as in
  `let s = subject; out.v = s.x;`. The shader failed to compile. One named by a WGSL keyword is still read only as
  `subject.loop`. `params` read as a value is refused where the patch is made, not when the shader compiles.

- A frozen voice keeps the state it stopped with, and a voice's marks and `coast` their times, however often its rate is written
  after. The clock it last ran through an end, a start or a mark on could be let go of where it now stood short of it, rested at
  it, or had run back out of its start, and a frozen subject was then stepped to a later time, or a mark moved.
- A stateful subject whose voice was sought forward, state kept, to short of its stagger counts from when the voice next reached
  the stagger, however often the voice's rate is written after. It could go back to counting from before the seek.
- A child whose owner ran back within the history kept plays forward again as it did after a seek back, however many rates it was
  given since. A clock it was taken back onto could be let go of.
- A child whose owner is sent back each lap keeps no more past clocks the longer it plays, under a short `history.ms`. It could
  keep every one, and each write then took longer.
- A child's rate or seek written while its owner ran back still holds as the owner runs further back, after a seek back to it
  through a history store. The child went back to the clock before.
- A child keeps the date of what it read just before an owner above its own ran that owner back out of its start, however often
  its rate is written after. The clock that dated it could be let go of, and a staggered subject then started over.
- A voice sought in the frame its mix went inert, then given a new rate while it slept, keeps its state from the seek. The wake
  counted the state from the wake instead, so what it played in between was lost; so did the state of what an owner holds.
- A child's rate can be written after its owner's was written over 100,000 times within the history kept. The write threw a
  `RangeError` as the child's oldest clocks were let go of.
- A child waiting for its start stays while its owner's clock runs back but a ramp has yet to turn it forward again. It left
  at the first frame the owner read below 0, though the owner went on to reach the child's start.
- A grid set as a mix runs back takes hold from there where one of its size was set at a later time. It was dropped as a repeat,
  though the later one was not in force yet, and the grid stayed as it was.
- A mix with no history has a `horizon` of NaN once dropped as the last mix on its transport. It read -Infinity, as if it could
  seek anywhere, until another mix joined.

- A show, or any owner, holding a named cue with several layers settles `played` true once they have played, and keeps its
  `coast`. It settled false, since the voice that carries the cue's name was counted as one that never finished.

- **A named cue with several layers has the `out` and `coast` of its last layer.** Its `out` was read as its end, so a cue anchored
  to it waited for the fade to finish, and it never had a `coast`.

- A `trace` over a window the mix's `grid` was on for only part of samples it. It gave the part with no grid as one flat
  step and called it `exact`.

- `Mix.blend` says that its signal is read again within a frame after an input changes.

- `Transport.prepare` says that what it loads expires by host time too, so a paused clock can need it again.

- `Transport.rate` says that a transport with no history and no mix on it runs backward without a tape, and that a mix cannot
  join until it is turned forward.

- `Ticker.after` says that it skips a frame that shows nothing new, even while a `hold` keeps frames coming.

- `KindInput.length` says that it is the length a show's factory builds its patch to, not how long the cue plays, and when it is
  undefined. `Show.duration` says that it gives that length too, even to a cue that freezes after and so gets no end.

- `Query` says that a voice that left beyond history's reach, or at all without history, answers only where nothing the mix
  still knows matches, whatever the `resolver`.

- `Hit` says that it plays only as its voice's clock runs forward, as an owner's `hits` already did.

- An item whose `take` threw is not taken again when its time moves, as `BookOptions.take` says. It was when a retime, a
  pause or a fade moved it before it came due. A seek that has the mix play past it again still books it again.

- **A booking goes by the outside clock to say whether it has yet to play.** `Booker.cancel` and a seek back left alone one whose
  host time had passed while the outside clock, such as a suspended audio context, was still short of it, so it played
  after the cancel, or twice after the seek.

- **A channel with a `scale` and no `rest` is refused, by `cue` and by `fold`.** The `scale` was never called, so a voice at
  weight 0.5 contributed in full. Give the channel a `rest` to fade toward, or drop its `scale`. A blend rule
  such as `overlay()` given to a kit bare, not inside `color()`, is now refused by `cue` too, not by the first probe of two voices.

- `Mix.probe` and `Projection.probe` say that `out` is reset before any patch is read, so a patch can't read its input
  from it: to apply a pose to its own subject, probe into a separate object.

- A probe into an object whose fields share one array no longer writes a `vec` over the value of a custom channel that
  rests at a number but can hold an array.

- A probe into an object whose class has a getter for a channel with no rest no longer throws where the getter gives
  `undefined`.

- History with `inputs` tells a host field that changed from one that didn't for every type `structuredClone` copies by
  value. A read back called a channel `stepped` where a patch read an unchanged `Error`, boxed primitive, `DOMRect`, or
  view of shared memory, and kept the old `maxByteLength` of a buffer the host replaced. Shared memory written in place is now recorded.

- History with `inputs` keeps every host value read in a frame that `touch` was called more than once in. `touch()` dropped
  the values `touch(subject)` had recorded in that frame, before and after it, so a read back could show another subject's value, or call a
  channel `exact` whose step had read a value since replaced. A touch of one subject no longer shows in what another reads back.

- A subject brought back into a voice it had faded out of reads as out of it after a seek or a read back to while it was
  out, where a record from after it came back was shown.

- A subject dropped after an earlier seek back keeps its state when a later seek goes back to before the drop. It was put
  back as it stood at the earlier seek, or met afresh.

- Seeking back over subjects keyed by a string or number, first read and dropped after the moment sought, no longer keeps
  their records for the voice's life.

- A voice anchored with `resolver: 'next'` starts at the mark it waited for once a grid coarser than `history.ms` lands it, where
  a history store had taken that mark and the voice moved to a later one.

- `Mix.marks` and `Transport.marks` throw `HistoryMiss` only for a range that holds an announcement memory let go of, not for one
  between two of them.

- A mark announced for a time before the oldest rate change memory still holds reads at its true mix time once `prepare`
  loads the older changes back. A history store was given its time by the later rate, for good.

- A read back to before a rate change times a paged mark still ahead of it by the rate then, as a seek there does, and both
  tell a mark ahead by host time, so one behind a clock that later ran backward is timed right too.

- Pages loaded by `prepare` and never read are let go of after `history.ms` of host time on a paused mix with nothing left to page, where they stayed for good.

- A history store is given the host fields a touched subject read where `keyOf` threw at the first probe and answered at the next.

- With a history store, a paused mix pages the step counts it lets go of, where it dropped them, and no longer keeps rows
  of a subject's earlier lives for frames it has let go of.

- Seeking a handle and probing over and over in one frame, under `history`, no longer grows memory with each seek.

- Bounds hold every bigint to a bigint inside them. An array of bigints was given a number where one was clamped, a bigint
  on its own wasn't clamped at all, and bounds of `[Infinity, Infinity]`, which hold no bigint, gave the largest a typed
  array stores instead of throwing.

- **Every value a pose takes from a patch or a channel is copied by one rule.** A plain object on a channel with no rest
  was the patch's own, so editing a probed pose edited the patch. A channel's `copy` was asked only for its rest, so a
  value it tells apart by the array it made lost what went with it. An array `copy` had frozen was written into, which threw.
  `fold` copied an object before `merge` saw it, where a mix did not. A bounded rest is compared as `copy` makes it.
- A trace breaks a fade where its easing passes 0 or 1, as `{ linear: [0, 2] }` does, and the mix holds the weight there, so an exact run no longer jumps past the last of the rise.

- A trace with `bends` joins an easing with a vertical tangent, as `{ bezier: [0, 1, 0, 1] }`, to the ends of its stretch instead of showing a jump there. A function easing that starts or ends that steeply is read on the grid.

- On the mix's grid, a trace after a seek back steps on the grids and at the calls recorded ahead, as `project` reads them. A run over a window behind the mix's time, or with its grid off for part of it, is no longer marked `exact`.

- A trace kept across a `gain` write reads every subject at the new gain, where one it had read before stayed at the old.

- A trace on the mix's grid ends on the value at its end, with the step there where a cell begins at it, instead of repeating the cell before.

- A trace given its own `grid` is no longer refused for the number of cells the mix's grid has, one on the mix's grid is no longer refused for the 5 ms steps it does not take, and changing an options object no longer changes a trace already made with it.

- An easing that a trace fits a bend with, or that `Bend.off` runs later, is refused a change to its mix, as it is during a projection.

- A trace keeps a `keys` voice's number channels exact when another channel of the same patch holds something else, as a string or a vector.

- A trace bends through the rest of an eased, sprung, or waving stretch its voice was paused in, once a rate ramp from 0 resumes it, where it drew a straight line marked exact.

- A trace plans a voice's own fade out where the voice ends before a fade set ahead, at its own length and under `freeze: 'before'` too.
- Two seeks of an owner made at one mix time date its children’s state as two seeks of a child do: one the first seek took
  short of its start begins again from there.

- A voice an anchor starts while its owner’s clock stands still is dated from that start, not from when the clock first
  stopped there, so its state steps through none of the time it waited. An owner waiting so shows its children nothing.

- A child whose owner opens past its start, by a remap or a `seek` at its cue, fades in from when the owner starts. It
  used to appear at full weight, its fade in spent before it could show.

- A subject frozen at the edge of a remap’s plateau, before its start or after its end, steps until its clock leaves the
  plateau, however far apart its reads are.

- A mark or an end on the clock of an owner that runs back inside another that does is timed from the edge of a remap’s
  plateau that its clock meets first.

- A span stays past its budget while a child waits on an `earliest` anchor with no answer yet, and places it once the
  anchor answers. It used to leave at its budget and drop the child.

- A child cued after its sibling was read in the same frame waits for the stagger that read found. It was placed as if
  the subject had not been met, and overlapped it.

- A fit no longer counts as skipped a child still waiting that its handle turned back, which plays back in full whatever
  the fit asked.

- A span times a child its handle turned back, or on again, by where that child’s clock really leaves. One turned back
  while it waited, or by a ramp from its start, counted for no time, so the next played over it.

- A span’s own `fit` sees a nested span with neither `priority` nor `parentPriority` as `strong`, the default it holds, not
  as `weak`.

- A span with an unbounded `faster` child beside one that fills its budget alone speeds the first up just enough, where it
  stopped about 1 ms short and spilled.

- A span whose own `fit` speeds up a child with a rate written on its handle counts that child at the rate it keeps, so
  it spills where it used to run past its budget with `fell: false`. The fit sees such a child as `Claim.pinned`.

- `conclude()` jumps each child at its own floor. A child behind a nested span, or behind one with a later `earliest`,
  used to wait for it. A plan says so per child in the new optional `FitPlan.jump`, which a fit of your own can set.

- Grid changes made over recorded calls keep their original tape ownership when playback catches up during a debugger hold.

- Watched subjects expire after two host frames during paused holds and across seeks.

- A debugger's `knows` keeps the subjects a mix was read for before its first sync until that mix itself moves. A first sync that
  threw after another mix on the transport had moved made it forget them.

- The doc of a debugger's `knows` says that a `probe` given a `role` does not count as reading its subject.

- A voice cued before the first sync that finds it already past its end is warned of on every mix on a transport, not only the
  first to move.

- A call a booker's `take` or `cancel`, or an `onSeek` listener, makes while a debugger's hold moves the clock is the host's: a cue is
  recorded, and a rate or seek waits for `free`. A cue made in a held sync's `take` was lost on a seek back, and a rate set in a
  held seek's `cancel` took effect at once.

- A watched frame begins once its mixes have moved, before any callback made in it. A subject read by a booker's `take` or a wake
  listener left `subjects()` a frame early, and so did one read as a mix running back came to rest.

- A frame handed to a watcher stays closed. Another mix's watcher could reopen it by a read, and it came again on a later sync. A frame a
  watcher began by its own sync is handed over once the outer sync is made, not a frame late, and is kept under a paused hold.

- A seek to the frame a mix already stands at hands watchers nothing and expires no subjects.

- A debugger's hold stops the clock however the host calls it. A `sync`, `seek`, `ramp` or `rebase` the host had bound before the hold
  went past it and moved the paused mix.

- Watching or holding a mix leaves a host's own wrapper on `transport.sync` in place. One made before the watch was skipped while it
  lasted, and one made during it was lost when it stopped.

- A seek to `{ frame }` made with a watched read pending goes to the frame it was given, on a mix or through a debugger's hold. A
  watcher that changed the object, or sought back past that frame, sent it to another frame or had it throw.

- A debugger's hold counts its first gap from the host's last sync. A second hold, taken before the host synced again,
  counted from the time the first one stood at and leaped ahead.

- A held sync or step that throws before the mix moves leaves the hold's clock where it was. The next `step` went on to
  where the failed one was headed, and a mix whose first sync failed under a hold started at that sync's time.

- `WatchedFrame.timestamp` is the host's timestamp at its last sync in every frame a debugger's hold makes, for a dropped mix, and for a
  watch begun during the hold or after another stopped. It could give the hold's own clock or an older sync's timestamp.

- Debug watches and holds refuse prohibited clock changes before delivering frames, changing state, or queueing host calls.

- Watching a mix no longer keeps pre-sync subjects known after the first sync.

- Dropped mixes report their stopped frame number and cap their watched history reach at the stopped time.

- A debugger's `read(subject)` shows a mix as it stands after a sibling drops from its transport. It left out a change
  made since the frame's read, such as an immediate `mute`.

- A mix dropped from a transport with no history reports its `reach` as the time it stopped. It fell with the transport's
  clock when that ran back.

- Watched events retain the tags present when the host drained them.

- Watched frames omit probes and pulls made from inside another read.

- Watched probes honor the requested role and fill its role weights.

- Rate writes from wake listeners during a held clock change wait until release.

- A hold freed by a wake listener no longer wakes the remaining members twice.

- A freed hold releases the restoration closures for former transport members.

- Queued numbered seeks fall back to reachable time when their retained anchor expires.
- A fractional stagger on the GPU stays in its current pass until the subject reaches the seam,
  and is on the start, seam or end it lands on exactly.

- Seeking back restores capped fixed steps from the frames that actually read each subject.

- Fixed-step history attributes sends to their own step, and failed steps discard their own queued events.

- Active fixed-step subjects age out send history even after their last event.

- Rest checks use the function patch’s current weight and the subject’s historical host.

- A bounded role member waiting for its stagger no longer changes the order of the blend.

- Repeated GPU subject drops keep one snapshot for drops that a seek can only cross together.

- GPU reads preserve newer timing after a seek and recalculate future stagger timing when the voice clock changes.

- Nested reads preserve the calling step’s subject state, timing and replay send cutoff.

- A probe retried after a state initializer throws during a seek rebuild initializes fresh state.

- **A frame that numbers many subjects no longer asks every voice about each one.** Since 1.11.0, each subject a mix
  met for the first time was checked against every voice off lanes, so cueing 10,000 one-subject `fn` voices made the
  first frame take about 430 ms. It is back to about 22 ms: the voices off lanes that name subjects are looked up by subject.

- `Ticker.after` and `Ticker.hold` say when a frame skips the `after` callbacks: one that shows nothing new, as between the
  lines of a `grid`, even under a hold.

- A `ticker` keeps one timer for its sleep. A `wake` from an `after` callback left a second one, which could ask for a frame
  after `close`. A boundary more than 24.8 days off, past what `setTimeout` takes, had it ask for frame after frame, and
  removing a mix left the timer toward its boundary running.

- A mix whose `onWake` throws as a `ticker` adds it is not added, where it stayed half added and could keep the loop running.
  One whose unsubscribe throws as it is removed is still removed, and no longer syncs.

- **A booker takes a mark announced, or a voice cued, right after a seek of the mix.** Made before the next sync, it fell
  on the seek's own host time, and was skipped as one from before the seek.

- **A booker goes by its outside clock alone for what has played.** Going by host time, it booked a note again that a clock
  jumping ahead had played, dropped one still queued on a suspended clock, so `cancel` couldn't reach it, and on a seek
  canceled notes already heard. A note a suspended clock stalled short of is now taken again, late. Where a voice's hit had
  passed but not yet sounded, seeking that voice cancels it.

- A booker takes a hit exactly where a ramp turned its voice back, where the turn was as late as `late` allows.

- **A booker takes a hit that a voice reaches as its owner's clock turns.** A voice run back by its own rate runs forward
  while its owner does run back, and where the owner turned, the hits nearest its furthest reading were never taken. Hits are
  now timed where the voice comes up to them: one it first ran back through was booked at that moment instead, and
  one already played could be taken again once a later hit moved.

- `Watched.watch` reports each channel's own values for a `pull` whose arrays overlap. Every channel sharing an array
  showed the numbers of the one written last.

- A `place` made inside `Mix.call` gives its subject the same index and leaves its position alone when a seek forward makes the call
  again. The subject lost the position `put` had given it since, and one placed, dropped and placed in the call had its indices swapped.

- A read ahead past a recorded `place` gives the subject the index a seek there does, after a new `plot` too. It could share one
  with another subject, so an `around` or `within` voice showed on both, or read a position from spare room in the plot's array.

- An index held for a `place` that a seek back took back is handed out again once the tape discards the call, or at once with no
  tape. Seeking back and placing a new subject over and over took a new index each time.

- With a `grid` coarser than `history.ms`, a seek or read back to a frame still in reach finds a subject dropped after it at its index,
  and one placed after it at none. History let go of the two by the time the grid rounded them to, before the frame itself.

- A read ahead past a recorded change of a transport's `grid` samples each frame before the change on the grid it had then. A patch that
  steps was stepped at the new grid's times.

## 3.0.0

### Breaking

- **Types only: a kit refuses a channel narrower than the values its pose holds.** `sum()` was taken for a
  `number | string`, and added or joined whatever the voices gave it. Give a channel that takes every value, or narrow the
  pose's type. A vector of a set width still fits a `number[]`, and a patch may still write fewer values than its channel
  takes. A patch's `kit` is typed `PatchKit`, where it was `Partial<Kit>`.
- **Types only: `cue` refuses a patch written for only some of the mix's subjects,** unless the voice is limited to those
  by `subjects` of that type or a `target` that is a type guard. The patch was handed every subject, and threw or read
  `undefined` off the others. `blend` and bound cues are held to it too, and `bind` takes the type of the subject it is
  given. In an arc's part or a show's kind, `subjects` or any `target` is enough, since a list of voices cannot say
  which type each is for. `ArcVoice` and `KindVoice` are now types, not interfaces to extend, and a wrapper that assigns
  `mix.cue` has to write its parameter's type.
- **Types only: `setting` from `/testing` requires the `state` and `host` its type arguments promise.** Left out, they were
  `undefined` under a type that said otherwise. Pass them, or let the type allow `undefined`.
- **`keys` throws for a stop's `handles` on a channel that `lerpBy` interpolates.** They did nothing. Drop the handles, or
  have `lerpBy` give `undefined` for that channel. `pace` still passes over such a channel.
- **A mix dropped from its transport is `inert`, and its `next` is `Infinity`.** No frame reaches it, but `inert` could
  stay false for good, so a loop that waited on it never slept, and `next` gave a time to sync at. Test for the drop
  yourself where you read either as "still playing".
- **`sync`, `seek`, `rebase`, `ramp`, `prepare`, and a `rate` write on a dropped mix say it was dropped.** They threw
  before too, but told the host to make the call on the transport, which no longer moves the mix.
- **A handle's call with a mistake in it throws whatever the voice is doing.** `fade` with options it refuses,
  `rise({ over: -1 })`, `release` on a voice that is no arc, and `to`, `push`, or `set` on one whose patch lacks them
  threw while the voice played and did nothing once it had left. Correct the call, or make it only on a voice that takes it.
- **A voice cued inside `Mix.call` is `done` once a seek goes back to before the call.** Its handle read `pending` for
  good, though the call made again cues a new voice. Take the handle from the latest run of the call.
- **`fade({ subject: undefined })` throws.** It took the subject `undefined` out of the voice and left the rest
  playing, or, where the voice was an owner or the fade had an `at`, faded all of it. So a subject lookup that found nobody did nothing, or
  faded everybody. Test for a missing subject before the call, and leave `subject` out to fade the whole voice. A mix
  whose subject is the value `undefined` can no longer fade it alone. `mute` refuses the key too.
- **`fade({ at: 'rest', over })` on a handle no longer compiles.** It always threw. Leave `over` off. `mute` still takes
  the pair, as the owners' ramp, and has a type of its own for it, `MuteOptions`; a variable typed `VoiceFade` that
  holds both is now `MuteOptions`.
- **`mute` refuses options it cannot carry out before it fades any voice.** A `deadline` without `at: 'rest'` passed on
  a mix with no voices, and a `subject`, from JavaScript or a cast, could fade some voices before it threw at an owner.
  Use a handle's `fade` for one subject.
- **A fade's `at` is a number or `'rest'`.** Anything else, such as `'Rest'` or `null`, faded at once and now throws. Leave
  `at` off to fade now. `at: NaN` throws from `mute` with no voices too.
- **An anchor with no form, two forms, or a field its form does not take is refused** wherever one is given: in a
  placement, as `earliest`, inside `all` and `any`, in a show, and from `history.revive`. These were accepted from
  JavaScript, JSON, or a cast: `{ of, after }` followed `of` alone; `mark` beside `after`, `with`, or `before` and `by` on
  a join did nothing; and `of` with no `mark` or an empty `earliest` waited for good. Give one form, use
  `{ of, mark }` for a mark, and give a join's members the offset.
- **`earliest` is checked as a placement is.** `NaN`, or an anchor with a `by` that is not finite, throws at cue.
- **A voice that `history.revive` gives back with both `subjects` and `target`, or with a placement `cue` refuses,
  throws.** It came back unchecked, and the engine and the GPU evaluator each followed a different one of `subjects` and
  `target`.
- **An easing object has one form.** `{ bezier, steps }` played the bezier and `jump` beside `bezier` or `linear` did
  nothing; both throw, as does `{}`. Keep the form that played. Types already refused these.
- **`probe` refuses `roleWeights` without a `role`,** in types and at the call. It left the map as it was, holding an
  earlier read's weights. Pass the `role`, or leave the map off. `ProbeOptions` is now a type, not an interface; one that
  `extends` it has to intersect it instead.
- **A spec that may name `subjects` or a `target` no longer compiles at a bound cue.** A `VoiceSpec` in a variable
  passed the type and threw when it named either. Type it `BoundSpec`.
- **`blend` refuses a spec that names `patch`, `weight`, `role`, or `within`,** in types and at the call, as it did
  `replaces` and `as`. From a `VoiceSpec` in a variable or from JavaScript, the first three were dropped without a word,
  and `within` bounded the members though the type left it out. Leave them out, and type such a variable `BlendSpec`.
- **A subject or rest fade on an owner's handle throws once the owner has left,** as it does while it plays. It did
  nothing.
- `shaderPatch` refuses a body or helper that reads a name the gpu engine's kernel has for its own use, such as
  `values`, `table`, `frame`, or a `blits_` function, and does not declare it. It compiled, and read the engine's
  buffers or worked only beside some channels. Declare the name in `helpers`, or pass the value in `params`,
  `fields`, or `tables`. To call a `blits_` function, include `OVER_WGSL` in `helpers`.
- **`mix.velocity` answers how fast the subject moves in mix time, and `replaces` hands that on in the new voice's time.**
  Each voice counted at its handle's `read`, per second of its own time, so one paused, sped up, run back, or under an owner
  at another rate still lent its forward 1× speed, and a voice replacing it started at that speed whatever its own rate.
  Each voice is now scaled by how fast its clock runs through its rate and its owners', and the replacing voice takes the
  sum divided by its own (a replacing voice cued at rate 0 takes it as at 1). `Handle.read` still answers in the voice's
  own time.
- **Types only: `Track.velocity` gives `number`s, not the samples' literal types.** A `track<0 | 1>()` typed its slope
  `0 | 1`, so 50 units a second could index a pair. Take the velocity as a `number`.
- **`track` takes `axes` for samples that are arrays,** as `track<[number, number]>({ axes: 2 })`. Before its first sample
  such a track read the number `0` under a tuple's type, so destructuring it threw; it now reads a zero on each axis. A
  sample of another width throws, after `clear` too. A track of plain numbers needs no change.
- **Types only: `fling` refuses a motion that takes only some numbers.** One whose `set`, `push`, or `to` took `0 | 1` passed,
  and was then set to wherever the pointer was. Have them take any `number`, and round there.
- **Types only: `fling` takes `home` only with a motion that has `to`, as a spring does.** A glide with `home` passed the
  types and threw. Leave `home` off, or drag a spring.

### Added

- `Hold.setGrid(grid, mix)` sets one mix's grid at once while a debugger holds its clock. Writing `Hold.grid` sets the
  transport's, and threw where another mix on it had a different grid. With no `mix`, or on a transport with a grid of
  its own, it sets the transport's too.
- **`layHex(poses, under)` lays several color poses over a base and rounds once.** A `toHex` laid over another's result
  starts from bytes, so a `divide()` pose over a `multiply()` one of the same color missed the base by a byte here and
  there.

### Fixed

- A child stepped to its start or its end by an owner taking it back over a seek steps to when that happened: where its
  rate was written at the seek too, where a remap higher up held it there, and where its owner stood still at the seek and
  then moved on. It was dated from another time, or not at all.
- A child whose rate is written often keeps the dates of its records where an owner above its own was reversed, and took
  its owner back over a change of rate or a seek. The clock it read furthest on there was let go of, so they moved.
- A child sought ahead, taken back before that seek by its owner, and turned by an earlier ramp there keeps the dates its
  records had. The turn counted as a new seek, so a staggered subject already met started over.
- An owner whose rate is written every frame keeps the clocks that date its children's records where it ran back through
  them, and where a child was sought past what its owner had read. Those could be joined, which moved the dates a little.
- A record of a child sought past its time, whose clock a ramp or its owner then runs back to it, dates from the seek, as
  one of a voice with no owner does. It waited for the clock to come back to it, so a staggered subject showed nothing.
- A seek that brings back a subject's later life from a history store no longer costs an earlier life its step count in a frame both sent in, where the store loads only what `load` asks for. The later life paged again wrote that frame's row without the earlier one.
- A frame two lives of one subject sent steps in keeps each life's count once in a history store. A voice whose paging failed partway, as when its patch's `pack` threw, lost the earlier life's count on the retry, so a rewind to that life could send its steps again; and each seek back that had a life page again listed it once more.
- State a patch keeps with `setting.keep` stays with its owner when a record a history store gave back is paged again before every owner has asked for its state. The second paging forgot which owners had, so a read that asked in another order gave one owner's state to another.
- A patch whose `pack` hands back one object it reuses keeps each subject's own state in a history store. Records that left memory together were handed over holding that one object, so every subject came back with the state of the last one packed.
- A subject taken out of a motion patch by one voice's `fade({ subject })`, or by another mix's `drop`, starts afresh in every other voice that plays the patch, on lanes as off them. A lane kept the number the patch had given the subject, so it played the old motion on, then the motion of whichever subject took the number next, and missed later retargets.
- A probe a mix answers from its lanes makes each new array with the channel's `copy`, where it has one. It spread the rest instead, so a channel whose `copy` registers the arrays it makes, as in a `WeakMap`, was handed back one it had never seen.
- A probe into an `out` that inherits a value for a channel with no rest reads `undefined` there when no voice contributes to it, whichever path answers. A mix answering from its lanes cleared only the pose's own value, so the inherited one showed through as if a voice had given it.
- `next` answers for the way the mix's clock runs. Run back, a mix on a `grid` gave `Infinity`, so a `ticker` slept while it should have kept moving; it now gives when the clock comes back to the start of its cell. It also counts a grid set or turned off before the next boundary, which it ran past.
- Replaying a recorded grid change on a shared transport no longer throws when a grid held at the other level conflicts. The recorded grid wins when the held change would otherwise be written to the tape.
- A `grid` set after a seek back keeps the cells it counted once the mix plays past its recorded calls, where the last grid recorded has the same size. It moved to the recorded one's cells. A recorded grid played again under one of its size is kept too, so a seek on past it lands on that grid, not the one before.
- A seek back on a mix with a `grid` leaves `now` at the time sought. It read the time rounded down onto the grid until the next sync, and a grid set there counted its cells from the rounded time.
- An owner whose `remap` holds its children's clock at a child's start while it runs back stays for that child, which can start there. Where a sibling finished in the same frame, the owner left and the child never played.
- A span refitted for a child's backdated fade reads its clock by the writes made by then. Under an owner that had since run back, a `rate` written after the fade counted too, and the children still to come were placed and fitted by the wrong time left.
- A mix lets go of the subjects read before its first sync once it first samples. It kept every primitive subject so read for its whole life, for the debugger's `knows`; a subject read only then is known again once the mix reads it or a voice reaches it.
- `atRest` no longer answers from the pose of a probe or pull made as an aside, such as a patch's read of the subject it is writing. That pose was never given to the host, and where the outer read then threw, `atRest` reported it rather than folding the subject as it stood.
- A role probe (`probe(subject, out, { role })`) before the first sync, or on a mix with no role voices, reads inside a read as every other probe does, so a channel's `copy` callback that writes to the mix is refused there too; it went through. A role probe made where a sibling mix was dropped this frame reads the mix as it stands, with the members cued since; it read the frame as it stood before the drop and left them out of the pose and `roleWeights`.
- A role on lanes travels between its members by the channel's own interpolation when a stock `sum`, `mul` or `max` channel's `lerp`, or a `vec` member's, was changed. Pulled through lanes, such a role lerped linearly and gave another value than the same role off lanes: two members at 0 and 8 with half weight each and a `u * u` lerp gave 4 in place of 2.
- A voice sharing one record across subjects keeps the state each of two nested calls keeps, where its patch, called for one subject, reads another whose call keeps state first. Only the inner subject took its record, so what the outer call kept was lost and its subject started over at the next frame.
- A voice meets a subject once when its own `target`, `stagger` or `state` reads that subject. The read inside met it too, so the voice made two records for it and counted it twice, and a fade at rest waited for one subject more than there was.
- A probe a `target` or `state` callback throws out of partway through linking a subject no longer keeps the voices and records it had gathered alive. They stayed in the mix's scratch until a later link wrote over them, so a subject dropped and voices cancelled after the error were held on.
- A voice paused at `rate: 0` with its clock already past its last pass, as one cued with `rate: 0` and a `seek` beyond its length, completes at the next sync. It stayed live, and its `played` pending, until something else visited it.
- A cue its mix refuses, as when the mix's `reduce` throws, no longer changes a motion patch another mix is playing, nor stages a GPU timing buffer for a voice that never joins. An angle mix's refused cue turned the other mix's tween onto the short arc, and each refused staggered GPU cue kept a buffer until the GPU side was cleared.
- A `replaces` cue that would not start at its cue is refused in every form, as documented: one with an out-only anchor, and one cued while the mix dozes after `inert`, which starts only at the next sync. Each was accepted and took its predecessors out at once, so the subject lost their contribution while the replacement waited.
- A staggered voice that plays on lets go of the records it listed while their delays were still ahead once the last delay has passed. It held them, with their state and subjects the host had let go of, until more subjects joined the list or the voice ended.
- A motion voice under history no longer grows a record per frame while the clock is held at rate 0 and the host keeps probing and dropping a subject inside its stagger. Each drop was kept until mix time passed it, which it never did; now a drop that a later one of the same subject stands for, with no frame a seek can land on between them, is let go.
- A seek back before a motion voice let go of an object subject, once the host has let go of the subject too, no longer puts the subject's key into the voice's waiting set in its place. The store's record of when the voice let go left out that the subject was an object, so it came back as the bare key from `keyOf`.
- A subject a voice's `target` turned away, probed under a history store whose `keyOf` threw, is asked again on the next probe. The voice recorded the turn-away before asking for the key, so a retry once the host could key the subject skipped `target` and `keyOf` both, and the subject stayed unreached with no key paged.
- A `pull` that throws partway, as when a patch throws, leaves the motions of the subjects it never read as they were, on a mix without `history`. It had already applied their due retargets, sets and pushes, or started the motion of one first read then, so a `seek` of the voice back to before the change played the new stretch from its start.
- A mix that `pull`s while paused no longer holds on to every subject dropped since. Each subject dropped was kept against the last two frames' pulls, read in them or not, until a pull at a new time replaced them.
- A retarget from `'current'` takes no empty vector from a `pull` for a zero-width `vec(0, …)` channel no voice had written. The pull's history read every such channel as `[]`, though its output cannot tell an empty vector from none; it now leaves the channel to the fold and its rest.
- A retarget from `'current'` leaves at the speed two `pull`s measured when they wrote several channels into one array. Such a pull was left out of what the mix remembers, since by its end a later channel had written over an earlier one, so the retarget started from rest.
- A shader body pairs `<` and `>` as WGSL does, so `if array < phase && phase > (params).threshold` binds `params`. The comparison's `<` was taken to open a template the `>` closed, which left the kernel unable to compile.
- A voice eased by a `linear` easing two of whose distinct inputs round to the same f32 stays on the CPU, with a reason saying so. Packed for the GPU, the curve jumped where it ramps. A fade in that a stagger eases by a function now gives the same reason as any other function easing.
- A voice eased by a `bezier` that rounding its control points to f32 turns into a different curve stays on the CPU, with a reason saying so. `[0.99999999, 0, 0, 1]` is nearly flat in time at its middle, and packed for the GPU it gave 0.5 at half progress where the curve gives 0.50147.
- An overdamped spring on the GPU keeps its position to f32 precision when its roots are close. Just above the old series cutoff, `(1 - exp(-z)) / z` lost about 10 bits, which put it as far as 0.00073 from the CPU's position.
- Two shader patches with the same helpers each keep their own module-scope `var`. They shared one, so a helper that counted in a `var<private>` gave the second voice on a subject the first one's count too.
- A shader patch whose helpers declare `table_<name>` for one of its tables is refused where it is made. The body called the table and the helpers called the helper, or the body threw a table's arity error at a helper's call.
- A shader body's `if(subject).x`, `return(params).g`, or `while(out).v` binds without joining the receiver to the keyword before it, which left the kernel unable to compile.
- A shader patch that reads `BlitsClock` or `BlitsTake` without declaring it is refused where it is made. It reached the kernel's own timing structs.
- `timing` of a voice whose `out` or `end` is anchored to another voice's mark places it as the next sync will while a
  ramp has yet to turn its owner back, as it did for one anchored to a number. It read the out the last sync placed.
- `timing` with `{ loop }` of a voice whose rate a write turned backward before it started starts it at the end of the
  passes asked about, as a voice cued with that loop and the same write does. It kept the end of its own passes.
- `timing`'s `shows` runs to the end of a fade out begun during the passes, as its docs say, where the fade runs on past
  the last pass. It stopped at the last pass, though the voice showed through the fade.
- `timing` of a voice that opens past its passes at an edge it freezes at, for its clock to bring back, says when it
  shows. It said `never`, though its frozen frame shows from its start and its clock takes it back into its passes.
- `timing` of a child its host wrote to keeps each of its clocks in force from the mix time it was written. A write
  made on a later lap of its owner was dated to the first, and a write made while its owner ran back put the clock it
  replaced out of force where it had already run, so `plays` and `shows` began where the child never played.
- `timing` of a child whose owner's remap holds a stretch of its clock still dates the child's passes by the way each
  stretch of the owner runs. Asked while an owner a ramp was turning back still ran forward, it put the far side of the
  turn at the plateau's near edge, and moved once the owner turned.
- `timing` of a child that left gives the rate it left at, and its `pass`, though its owner took up a ramp after. It gave
  the ramp's starting rate and no `pass`.
- A child that reached its end and is sought back before it, itself or through an owner between it and the topmost,
  reports the `coast` it has yet to reach, as a voice with no owner does. It kept the one it had already reached.
- A voice whose clock records are compacted keeps where an owner's ramp turned it around each time an owner above runs
  it back through the turn, not only the first time. Sought back there, it read straight between the records either side.
- A subject of a staggered child whose owner runs back past its start leaves where the owner closes, not where the
  owner would have read it below its start, where the child reads nothing.
- A voice whose clock, or an owner's, a ramp is turning around has its marks placed where that clock next brings it to
  them, not at a time already past, as if the clock had run at its first rate before the ramp. A voice on a ramp from
  rest whose owner has yet to reach where the ramp starts is no longer said to reach a time below it there.
- A stateful child sought while its owner runs back and speeds up dates its rebuilt state by the way its owner ran, not by
  its speed at the seek. Under an owner ramping from -1 to -3, a child sought 50 ms in started its state 12.5 ms late.
- `transport.drop` of a mix already dropped does nothing, where it threw. A mix made on another clock still throws.
- A mix dropped from its transport reads as it stood at the drop. Its pose, `grid`, `rate`, `ramping`, `marks`, and
  `timing` followed whatever the transport's grid, rate, rebase, or announcements did next.
- `done` resolves, and `played` resolves false, on a voice a seek took back whose cue a new branch then replaced, or
  that the host's `switchBranch` leaves out, at the next sync. Both hung. Picking its branch again gives fresh ones.
- A finished voice's `rate`, and its rate in `timing`, stay as they were when it left. They went on along a ramp that was
  under way, and one a store had paged out gave the rate of whenever it was paged.
- A bound cue takes `subjects: undefined` and `target: undefined` as left out, as `cue` does. It threw.
- On the GPU, and in `OVER_WGSL`, `colorMode` and `luminosity` no longer turn a color on the edge of the gamut gray,
  as they did a pure green.
- On the GPU, a role of ordered color blends gives nothing where its members' coverage sums below 0, as on the
  CPU. The negative color carried into the role's next member.
- On the GPU, the phase of a staggered voice far from the start of its pass keeps its low bits on a device that
  does not fuse a multiply and an add.
- A shader body can declare a local named as one of the kernel's parameters, such as `phase` or `lag`. The
  shader did not compile. A malformed table call is refused where the patch is made, with or without helpers.
- A motion voice's `landed` and `landsIn` count a staggered subject met and not read since by the
  stretch its first read starts. Off lanes, and on lanes until a lane played it, `landed` stayed
  false and `landsIn` 0 until something read the subject, and the mix did not go inert before then.
- A stateful child now reads back under `project` as it played: stepped to where it ran back past a
  start it reached after the copy the read began from, and kept, not started afresh, when its owner
  turns back while it runs back. A child sought past its end holds the state the seek rebuilt, where
  it stepped on to an end it had reached on the clock before the seek, and once its owner runs back
  past that seek, it steps no further than the end its rebuilt run reaches.
- `checkPatch` plays the patch in a mix rather than stepping it itself. Its steps now read the `pass`
  they are in, which was always 0, so a step that fails from the second pass on is reported.
- A velocity read, and the check that a `within` signal is 0 outside its bound, refuse a
  `setting.keep` that asks for its own owner while making it, as a probe does, where they overflowed
  the stack. A velocity read of a `shaderPatch` given a `velocity` passes `at` the subject's stagger,
  not 0.
- A patch's `step` is no longer handed a negative or infinite `dt`. A child whose rate was set while
  it waited, and whose owner then went back before its start, waits for that start again instead of
  stepping by the time left until it. One past its end whose clock runs back steps to that end only
  if it reached it.
- A stateful voice sought past its end and resting there keeps its state when its rate, or its
  owner's, changes. Its patch was stepped again, by up to all the time since the seek.
- A voice's clock is looked up at an earlier time on the clocks it ran on by then, where a seek that rebuilt its
  state, a `keep` seek of its owner, or a change written while its owner ran back or stood still hid some of
  them. A mark it reached is dated from when it did, and a stateful child whose owner turned back is no longer
  stepped again at the frame its rate is written, nor read differently after a seek back.
- A subject's start is dated from when its voice first read its delay, through every clock the voice and its owners ran on.
  It could be dated on a clock left before then, or never, where an owner ran back, was sought, or took the voice past it.
- A rate, ramp or seek written while the mix slept, which a mix seek back then ended, plays again from where it was
  written. It counted from where the seek landed, so the voice jumped ahead by the time between.
- A host call taped after a `rate` written behind a seek back plays again at the mix time it was made at. It was made
  at the time the old rate gave, so a voice's seek could land ahead of the mix.
- A child's `seek` or `rate` written while its owner runs back holds. It was undone at the next frame, as a change
  the owner ran back past. One written while the owner ran forward is still undone when the owner runs back past it.
  A stateful child sought so is stepped from the seek, as a voice running back with no owner is.
- A mix lets go at once of a voice that left for good, where its marks or its lanes held it until enough others had
  left. The subjects of the last pulls are no longer held once a cue takes `from: 'current'`, nor the voices of a
  future a seek back replaced.
- A child whose rate is written in the frame its owner seeks back, keeping state, dates its stagger and records from
  that seek once it has had many clock writes. Trimming its old clocks missed the owner's seek, and could let go of
  the clock that read a delay again, moving the date of what that delay dates.
- A voice past the clock writes it keeps whole dates a mark or a delay where its clock crossed it, after running
  ahead, holding, and running back short of it. Trimming joined the clock before the hold to the hold, and the joined
  clock ran on over the stretch it let go of, crossing the mark before the voice did.
- A seek or rate write made at the mix time a mix went to sleep, before it slept, stays at that time when a later
  change in the sleep is moved to the wake. Waking moved every clock written at that mix time, so the earlier seek
  read as made at the wake, in a seek back, a projection, and the dates of what it started.
- A mark of a looping voice cued running back keeps its date once the voice runs forward through it with its rate
  written every frame. Its old clocks were trimmed by a pass of their own choosing, not the one the mark is read in,
  and the clock that last ran forward through the mark could be joined, moving the mark.
- A voice with two problems warns of both. A placement that ends before it starts and a `within` ball that cuts off a
  nonzero weight shared one warning, so whichever came second was never printed.
- `track`, and a `fling`'s release, no longer count the motion before a pause longer than `stop`. A pointer that sat still
  and shifted a pixel as it lifted flung at the speed it had before the pause.
- A `fling` with `home` sends its spring there however the drag ends. A cancel, a lost capture, or a teardown mid-drag left
  the spring at the last held position.
- A `fling` no longer writes to a subject its motion let go of mid-drag. A move, release, or teardown after `drop` made the
  subject's state again, and it came back where the pointer had it.
- A `fling` torn down by a host its press woke releases the pointer. It kept the capture, and a drag nothing could end.
- A `fling` whose glide's `bounds` throw at the release still lets go at rest, so a subject past an edge springs back.
- A `fling` with `give: 0` keeps a subject caught past an edge where it is until the drag brings it in, as any other `give`
  does. It jumped to the edge at the first pixel.
- A `fling` whose bounds change under the drag holds the subject where it is. Bounds that widened moved it with the
  pointer still, bounds that went away lost that event's movement, and an edge that shrank past it counted as speed, so
  an outward drag could fling inward. An edge that moves in brings the subject within `give` of it.
- A `fling` on a target without pointer capture takes a new touch after it missed the last one lifting. Each touch has an
  id of its own, so it ignored every later one. Pass `isPrimary` on a stand-in's events, as a browser's have it.
- `checkPatch` takes a subject or state that still holds a buffer it transferred away, and reports a patch that transfers
  one of the subject's. It threw on such a buffer and on a `DataView` of it.
- `checkPatch` takes a `clone` or `unpack` that copies a typed array out of a larger buffer, as `slice()` does. It compared
  the whole buffer and the array's place in it. Where the state holds that buffer another way too, it still does.
- `checkPatch` reports a `clone` that shares a `SharedArrayBuffer` a worker is writing to. A write to its first byte during
  the check made the two look separate.
- `checkPatch` takes a state that names a class, such as `Float32Array`, or a function with methods, such as d3's
  `easeBackOut`. It reported them as state shared between subjects. Other data on a function still counts as state.

## 2.0.0

### Breaking

- The deprecated names are gone. A voice's `locus` is `role`, and a mix's `loci` is `roles`. `plot`'s cell is an
  option, `plot(subjects, xy, { cell })`, and a bare number there throws. `color({ lerp: 'oklch' })` is `ink()`,
  which also blends overlapping voices round the hue, `color({ lerp: 'oklab' })` is `color()`, and the type
  `ColorOptions` is removed.

- Motion channels must accept the full range of interpolated values and match tuple widths.
  Arc parts reject placement fields that the surrounding arc supplies.

- `Kit<Pose>` requires optional pose fields for replacement channels from `last()` that
  can omit their value. For example, declare `label?: string` when its channel is `last()`.

### Added

- `mix.timing(handle)` says when a voice plays its passes and when they show, in host time, as its
  clock, its owners' and its anchors stand now: how long a pass lasts, how fast and which way its
  clock runs, what its owners, anchors and fade cut off, and the freeze that applies. `subjects`
  asks for each subject's own passes too, and `loop` answers as if the voice played that many. An
  editor draws a voice's bar from it, and a scheduler reads ahead with it, without working out
  seeks, rates and owners again. Exported types `Timing`, `TimingOptions`, `SubjectTiming` and
  `Stretch`.

- Nested spans can set `parentPriority` independently of their own fit priority. A blend member
  can be `muted` to retain its playback and rest timing while its pose contribution is omitted.

- `mix.gain`, a multiplier from 0 to 1 on every voice's weight that the host sets and the mix
  keeps no record of: the tape doesn't take the write, a seek neither restores nor resets it, and a
  write made after a seek back leaves the recorded calls ahead in place. It reaches every path
  (the general fold, lanes and crowds, the gpu engine's rows, `trace`), and a patch's
  `setting.weight` includes it. For a frame loop that settles a page losing focus without touching
  its voices.
- `mean()`, a channel with no rest whose value is the weighted mean of the voices writing it: two at
  weight 0.5 give the point halfway between, one alone gives its own value at any weight above 0,
  and a pose omits it while no voice writes it. A crossfade between two voices travels from one
  value to the other, where `last` switches. `mean({ lerp })` averages any value through its lerp,
  and `vec(n, mean())` a point; a `vec` that mixes means with other rules throws. It folds the same
  in a role and in `fold`, and doesn't run on lanes yet. Exported type `MeanOptions`.
- `mix.trace` knows a `spring`, `glide`, or `fling` with no retarget or push to come: it gives
  each stretch as its two ends and a bend up to the time the motion is first found within its
  `settle`, and a line holding its target after, rather than reading it on the grid. A glide with
  `bounds` and a spring with no damping are still read on the grid. blits-tone writes these as
  ramps that stand no further off the curve than 1/10,000 of its size.
- `keys` takes `face: { channel, along, offset? }`, which writes `channel` as the angle a 2D vector
  track `along` heads in at each phase, the tangent of its path through any `handles` and `pace`,
  as SVG's `<animateMotion rotate="auto">` and Lottie's auto-orient turn a layer. The angle is in
  the `turn` the kit's channel vouches for (`angle({ turn })`), else degrees, plus `offset` in the
  same unit; where the path stands still it keeps the last direction it had. A stop that keys
  `channel`, or an `along` whose stops are not `[x, y]`, throws. Exported type `KeyFace`.
- `grid` quantizes what a mix shows: a `MixOptions.grid` (or `TransportOptions.grid`) of `ms`
  rounds every sampling read (`probe`, `pull`, a patch's `at`, signals, `step`s and
  `setting.timestamp`) down onto a grid of that many ms of mix time, so `grid: 1000 / 12` shows
  12 poses a second on any display. The clock stays exact: `now`, `time`, `when`, `seek`, the tape
  and host timestamps are not rounded. A `step` is handed the gap between rounded times, so 0, one
  grid or several; `stepMs` still steps on its own interval. `mix.grid` and `transport.grid` are
  writable, 0 turning the grid off, and a write is a host call the tape keeps, so a seek back
  restores the grid in force then; like a `rate` write, one made after a seek back leaves the
  recorded calls ahead in place, standing over their grids until a seek or until playback passes
  the last of them. `project`, `trace` and `seek` round by the grid in force at the
  time they read, and a `trace` given no grid of its own reads a gridded mix's steps exactly. A mix
  on a transport with a grid takes the transport's, and asking for a different one throws; mixes on
  a transport without one may each have their own. A grid that is not 0 or a finite number above
  0 throws.
- `mix.next(timestamp)` and `transport.next(timestamp)` give the host timestamp at which the mix
  next samples a new time, and `Ticked.next` lets a ticker ask it: a `ticker` whose every awake mix
  is on a grid sleeps on a timer until the soonest boundary instead of running every display frame,
  and skips its `after` callbacks on frames where no mix's rounded time moved and nothing woke it.
- `Watched.sampled` reads the time a mix samples at, and `Hold.grid` sets a held transport's grid
  at once, as the hold's own seek does; the host's grid writes wait for `free`, as its rate writes do.
- `probe(subject, out, { role })` gives one role's blend alone over the rest pose, at the weights
  the whole fold gives its members, as a side read that keeps nothing for later frames. Rapier's
  hand-back reads it.
- `Ticker.close()` ends a ticker for good: it cancels the waiting frame and lets go of every mix,
  `after` callback, and hold. A second call does nothing; `add`, `after`, and `hold` throw after it.

- The playground's compositions take a `place`, `(s, t) => [x, y]` in dots, that moves each
  subject off its grid place over time: `around` reads where it is, and the stage draws it there.
- The playground records level moves: with the transport's record switch on, a slider dragged
  while the score plays saves its moves into the level, and playback plays them back.
- The playground's booker can run on a clock of its own (`book.clock.rate`), with a "jump" button
  on the Events tab, and the score's Alt-drag links start from and land on group headers, writing
  a group's anchor.

### Changed

- `WatchedFrame.now` is the time the frame sampled at, which a grid rounds.
- A mix added to a ticker twice stays until both removes `add` returned are called. The first
  took it off before.
- A staggered subject that finished its passes on a voice running back holds its first frame while
  the voice waits for the others, as it holds its last frame running forward. It showed nothing.
- A `project` ahead calls `held` (`Projection.assess`) a channel that a voice faded with
  `fade({ at: 'rest' })` still writes: the read skips the frames between known events, so it
  cannot see the one a subject rests and leaves on. It said `exact` before.

### Fixed

- `mix.inert` is false while a voice frozen at its end is about to run back, or one frozen at its start to run on.
  A loop that stopped on it never played the voice.
- A voice whose clock has changed more than 256 times (a `rate` written or a `seek` made every frame)
  still dates a fade in and a stateful patch's steps from where its clock first got there, and its
  end from where it last did: for a subject first probed late on a voice that freezes after, runs
  back or is scrubbed, and for any after a seek back or `project` to before those changes. A stepped
  pose frozen at its end no longer moves on.
- Such a voice no longer keeps every clock it ran on, as a staggered or stepped one, or an owner, has
  since 1.10.0.
- A stateful child rebuilt by its own seek or its owner's keeps counting from there once its owner
  runs back past a change to the child's clock, or passes it again, however it is read. A later
  `seek(…, { state: 'keep' })` of the owner restarted it in ordinary play.
- A `seek(…, { state: 'keep' })` that takes an owner back past a seek or rate change of what it holds
  keeps what a stateful child has stepped. The child could restart, or gain hundreds of milliseconds
  of steps in one frame, and a late first probe, `project` and a seek back could each count
  differently.
- A stateful voice that a `seek(…, { state: 'keep' })` sent back keeps counting a subject's steps
  from there once its clock has changed more than 256 times, where a late first probe, `project`
  and a seek back counted from before the seek.
- A seek back, or `project`, to after an owner's seek steps a stateful child from where that seek
  rebuilt it, as it played, not from a clock it ran on before.
- A voice cued with a `seek`, or sought forward, keeps its origin when its rate changes after. Since
  1.10.0, a seek back, `project`, or a subject first probed after the change counted the fade in and
  a stateful patch's steps from the wrong time, and a later `seek(…, { state: 'keep' })` on a voice
  cued with a `seek` restarted a stateful patch's state in ordinary play.
- A sync that a `reduce` callback or a span's `fit` throws out of is finished by the next one, at the
  same timestamp or a later one. It used to leave that frame's starts and ends unmade until the clock
  next moved, and a span's children could stop advancing for good. `reduce` is asked once a sync, before
  anything moves.
- `mix.span` whose `fit` throws leaves no span behind. It left one with no handle.
- A `cue`, `blend` or `arc` whose `reduce` callback throws while it is placed leaves no voice behind.
- A patch, signal or other callback that reads the mix no longer changes where a `from: 'current'`
  voice leaves a subject from, or how fast, and one that throws while that is worked out leaves no part
  of it behind.
- A motion's easing that reads its own subject while a retarget lands no longer lands it twice.
- A callback that reads the live mix while a `project` read runs it gets the present, and no longer
  leaves a retarget out of that frame.
- A `within` finder that reads the mix no longer ends a voice fading `at: 'rest'` early.
- With lanes on, a callback that reads the mix no longer drops a voice starting that frame from the
  subject being read.
- A span's child that a later cue's fit skips shows its end at once, not its first frame until the
  next sync.
- A staggered subject still waiting when its voice, or its owner, ramps from running back to running
  forward fades in once its delay is past. It stayed at weight 0.
- A voice with `freeze: 'before'` and a `fade.in`, showing while it waits to start, keeps fading in
  from when it first showed once its start moves. A `seek` of its span that put its start in the past
  took it to full weight in one frame, on the CPU and the GPU.
- `mix.inert` is false while a landed motion's clock, or its owner's, runs back or is ramping to. It
  was true, so a loop that stops on it never played the motion back.
- A `seek` on a stateful voice running back no longer gives its patch a `dt` of `-Infinity`, which left
  its state broken for good, where the voice turned forward before its next read.
- A staggered subject under an owner fades in on time after a fit changes the owner's rate, its anchor
  moves, or the mix wakes from a sleep the owner was sought in. After a fit it could stay at weight 0.
- `marks` and bookers follow a voice in a nested span that waits again for its anchor, and one that has
  left whose owner's clock changed in a sleep or ran back past a rate change.
- An easing that throws while one subject's keys are read no longer changes a vector or color another
  subject was already given that frame.
- With lanes on, a tween's easing that throws as another voice joins no longer leaves voices naming one
  subject off it for the rest of their time.
- A span's `fit` that reads the mix during a sync no longer leaves a subject as it stood before the sync
  for that frame.
- A patch that reads its own subject as a voice fades `at: 'rest'` no longer has the voice leave before its
  other subjects rest.
- A `slew` or other follower weighting a voice under an owner whose clock stands still no longer starts
  again at a `touch`.
- A `step` on a span's child shown before its start no longer misses its first steps where the anchor it
  waits for left partway through the frame it starts in.
- `project(mix.now)` gives each subject its own vector or color from a `keys` voice. Off lanes it could give
  the one read last.
- A cue into a span held by a span whose own `fit` throws leaves no voice behind.
- A cue refused because a span's `fit` threw no longer keeps the span's waiting children from following an
  anchor that moved since the last sync. They started where it had been.
- A span running back keeps its layout as its children leave. Without `history`, one leaving had the
  span fitted again, which pulled a child it had yet to come to in to play at once.

- A voice fading out while an owner running back is behind its start fades to the end. It vanished as
  the fade began. A `seek` or `rate` written to it there takes hold at once, as before the fade.

- A span that an owner running back opens past its children's end plays them back, as a plain owner
  does. Its children ended at once, unplayed.
- Under `history`, a voice in an owner or span whose passes ran out no longer shows again for a
  subject staggered later that it first meets after that. Without `history` it never did.

- An endless voice cued backward shows nothing once its owner's own owner runs back past that
  owner's start, as any other voice there does. It held its first frame for good.

- Mix gain scales clamped voice weights uniformly, including in roles and on the GPU, so mean
  channels keep the same blend at every positive gain. Archive retries preserve step-send counts
  from earlier subject lives, and mark windows load independently of private marks on other mixes.
- Archived `setting.keep` values follow the live patch’s owner objects across changes in call order.

- Arc marks keep the reached enter and exit times when a clock changes, include a part's planned
  handoff and any marks it can reach during a scheduled fade, and stay consistent after arc
  retirement. Backdated fades use the clock that ran at their start. Releasing a sleeping arc
  takes effect on its next frame.
- Mark queries omit a cue canceled before it starts, keep reached marks when its rate changes,
  and refresh after wake or when a reduced-motion change is sampled.
- Length-settled undamped springs find their first rest window analytically. Exact bounded glides
  distinguish hard stops from asymptotic approaches and give the limiting springback pose at
  infinite time.

- Named layered show cues preserve distinct names on all layers. The cue's `in` mark follows
  the last layer to fade in, and custom marks follow the first layer that defines them.
  Kind cues accept explicitly undefined optional arc fields, and motion layers obey the cue's
  length even when the cue freezes after.
- An infinite keyframe patch holds its pose with a finite channel delay. Keyframe patches
  snapshot their default easing data, and retargeting with Penner easings matches the incoming
  velocity using the fitted curve's starting slope.

- An owner whose clock runs back lets go of a child still to start: without `history` the child
  leaves where the owner's clock reaches 0, or with the owner's last child if that is sooner; under
  `history` it leaves with the owner. It waited for a start the clock was moving away from, so an
  owner cued backward with a child placed after 0 never left. Turned forward before then, the owner
  still starts it. Under `history` a reversed owner now also stays for a child quiet past its passes
  that its clock is running back toward, so an owner cued with children at 0, 300 and 1000 and
  turned back at 350 plays the first again instead of leaving at 300.
- A pending voice whose rate turns before it starts begins from the end its new rate says, so one
  cued backward and turned forward plays from 0 instead of going `done` at its start, and the
  reverse plays back from its end.
- A mix that ran back through history and holds there at rate 0 (at the earliest moment history
  reaches, say) starts a voice cued at a host time once host time reaches it, as a live mix at rate
  0 does, instead of keeping it waiting until the mix plays forward. The start begins a new frame, so a seek back to the frame before shows it
  still waiting.
- A voice cued at a host time starts on time after a mix runs back and plays on again. Host time
  used to resume from the moment the run back sought to, so the start came late by however long the
  mix had run back.
- A same-frame owner weight refresh keeps the original catch-up interval, and a lane handing a
  weight to the general fold checks for input changes since the sample.
- Standalone folds copy nested arrays in replacement values. Traces mark representable isolated
  knot values as exact, and installed copies share the decomposition of nested vector spaces.

- A composition opened in the playground (a link, a file, or a preset) shows every score group
  unfolded, even one reusing the id of a group folded before.
- Shader patches pass the subject's stagger to their CPU callback and guard bound values against
  writes. WGSL table and helper lowering handles WGSL whitespace, authored type constructors,
  and coordinate comparisons using names that shadow built-in types.
- The GPU engine compiles one kernel for any number of subjects, so a subject list that grows or
  shrinks no longer waits on a fresh compile (and folds on a stand-in) at each new count.
- On a gridded mix, a probe off the lanes on a frame the grid holds hands back the subject's last
  pose instead of folding again: at 10,000 subjects and a 12/s grid, `keys-` reads 2.3x and `fns-`
  1.5x faster (`bench/runs/2026-12-11-held-poses-ab.txt`). A mix with a voice weighted by an input
  signal that does not report its changes, recorded inputs, or an `around` ball folds every probe.
- The debugger's watched channel metadata identifies kindless vectors as vectors, including
  single-element vectors read by `pull`.
- Dropping subjects no longer scans every row `pull` kept for the last two frames: a churning
  10,000-subject `pull` frame reads 1.25x faster.
- A subject first read while it holds its first frame on a voice that runs back, or that fades out
  once it has run back to its start, gets a `dt` of 0. Its patch or weight signal was handed
  `-Infinity` or another negative number.
- A mix with lanes rests once a staggered motion read before its start has landed. It never did, so
  a ticker driving it never slept.

- Role-only probes use isolated records, skip other roles and can report the weights they read.
  Projections apply the mix’s current gain, and held grid poses use the channel’s own copy method.
- Patch diagnostics sample elapsed time and only declared delta fields, and check mutation and
  aliasing across cloned records and serialized state.
- Bookers seeking within a sampling grid skip hits before the exact destination.

### Fixed

- `project(mix.now)` reads a detached mix where it stopped, numeric velocity queries accept the
  kit's declared key, and `blend` treats an undefined paging descriptor as omitted.
- Arc parts account for playback rate in their default duration. Show kinds use the piece's
  `length` for authored arc durations.
- A booker canceled between frames keeps bookings the outside clock has already played.
- Debugger clone types describe copied map keys, values and set entries recursively. Optional
  replacement channels can hold `null`, and a channel with no rest refuses an unused fold hook.

- Projections preserve an already sampled current frame, each motion stretch's committed bounds,
  owner weight timing, stagger answers across drops, and subject fades that have since finished.
  Future from-current cues can use the previous projected stop. Assessment of an exact saved
  sampler output accounts for the host fields the sampler already read.
- Paged keeps preserve shared references between owners. Paused mixes age out subject leavings
  with their retained frames. Replayed and new placements handle unpositioned slots consistently,
  and callable subjects are weakly keyed.

- A mix that joined on a branch a later host call replaced is taken off the transport by that
  call, instead of staying on it for good, synced every frame with no voices and still counted by
  `drop` and `marks`.
- A cue whose span's `fit` throws is refused before its voice is made, instead of leaving a voice
  with no handle and no tape entry that later fits still placed. The fit is tried once before the
  voice exists, and the cue's own fit takes that plan where nothing changed between.
- A mix the host drops under a debugger hold, behind a taped drop of the same mix, no longer
  makes stepping or seeking past that drop throw "not on this transport".
- A read ahead projected past many drops reads a subject's last pose in constant depth instead of
  through one wrapper per dropping stage, which could overflow the stack over tens of thousands of
  frames.
- Under `stepMs` with a history store, a subject dropped and read again in one frame keeps both
  lives' step counts for that frame in the store, so a seek back to it restores the later life's
  count instead of losing it.
- A record a seek back put back from after its subject was first met keeps that mark when its
  voice is stored and revived, so an untimed `to` or `push` made on it afterward waits for the
  subject's next read instead of landing at once.
- Under `stepMs`, a record a seek back put back from before play rebuilt it, then rebuilt by a
  handle `seek` before anything read it, sends what it steps again instead of holding back the
  steps play had sent.
- A read ahead whose copy of a voice let a subject go, asked about that subject after a later copy
  took it again, answers that the voice has no record of it instead of rebuilding one from the
  live mix.
- Under `retargets: true`, a host probing an object subject into its own object no longer keeps
  that subject alive for good when a channel's value is, or refers back to, the subject itself.
- `project` of a frame shows a child as that frame showed it where the host sought its owner to the
  child's start after the frame was read. It read the child as already started, and could read a
  `weight` written to it after the read too.
- A seek back drops the undrained events that playing on sends again, whatever they are stamped.
  Under `stepMs`, a seek to 155 between frames at 100 and 200 kept the events the frame at 200 had
  stamped 110 to 150, and they came out of `drain` twice; so did a later-cued voice's events after a
  seek to an earlier frame of a pause. An event sent from a patch's `at` is held back by its stamp
  instead, and stays queued.
- Under `stepMs`, a seek back to a frame where a subject had yet to be read since a second handle
  `seek` sends the steps that read takes, instead of holding back as many as were sent after the
  first.
- A seek back to the frame a mark was announced in, where a span's child waits on that mark through
  `earliest`, plays the child again when the mix moves on. The span compared the mark with the
  answer it had after that frame, saw no change, and never placed the child.
- A handle's `seek` or `rate`, or an arc's `release`, made while the mix sleeps counts from the wake
  again after a seek back to its frame. The seek or rate counted from when it was made, and the arc
  was never released.

## 1.11.0

### Added

- `layered(channel)` folds one subject's contributions in order over flat arrays, as a host keeping
  its own columns lays them: each run of `LAYER.mix` members folds as `role` folds them, a
  `LAYER.replace` member covers what is under it by its weight, and a `LAYER.add` member adds onto
  it. It takes a `sum` or `angle` channel, or a `vec` of them.
- Keys on a vector channel can travel a curve. A stop's `handles` give, per channel, the offsets
  of its `in` and `out` control points, and a segment between two stops runs as the cubic Bézier
  they make, straight where neither stop has a handle on it. `KeysOptions.pace` sets the speed
  along the stops: `'stop'` covers equal distance in equal time within each segment, and `'path'`
  ignores the inner stops' phases and travels the whole path at one speed, as SMIL's
  `calcMode="paced"` does. Such a voice stays off lanes (`offLane` `'path'`) and off the GPU.

## 1.10.0

### Added

- `transport.has(mix)` says whether a mix is on the transport in the frame it stands at. After a
  seek back before a mix joined it answers false, though the mix stays on the transport; a mix that
  joined on a branch a later call replaced answers false from then on.

### Breaking

- The `owns` remap type now requires the source window, as it already did at runtime.
- `glide` refuses `edge` or `stiffness` given without `bounds`, which it ignored: both act only at
  an edge of the bounds.

### Fixed

- A `from: 'current'` takeover on a number channel with a lerp of its own, such as a copy of
  `angle()` with a new `lerp`, departs at the speed that lerp gives, so a subject that crossed 180°
  just before it no longer swings the long way round.
- A span with `freeze: 'after'` settles its `played` at its `coast`, as the docs say, where it never
  settled while its frozen children kept it on.
- Under history, a child that finished while its owner played on, then left with the owner, ends
  where its own fade ended, as it does without history, where it used to end at the owner's
  departure and push an anchor `after` it that much later.
- A mix without history whose rate changes every frame under a voice that loops forever keeps a
  bounded record of its clock: only the clocks its listed marks and its bookers read, where it kept
  every rate change back to the oldest playing voice's start.
- `handle.fade` rejects an explicit `over` with `at: 'rest'`. `mix.mute` still accepts it to set the owners' ramp.

- Sleeping motion changes take effect at the waking sync. Traces skip unstamped writes, exclude uncertain wake times from exact plans, and leave unseen subjects out of live caches.
- GPU motion relisting releases old first runs, and replacement velocity updates prepared runs. Direct reads before release report zero velocity, and reentrant motion initialization keeps one run per subject.
- Exact damped springs converge at infinite time. Undamped springs find a shared settling window within one period.
- Interior keyframes return their authored values at exact stops. Keyframes snapshot nested arrays, and detached keyframe and wave callbacks can sample their original patch.
- Nested lane reads preserve the outer contribution’s weight and probe stamps. Lane rests account for quaternion sign, and bounded reads keep their reach through subject-table growth.
- Motion crowds preserve samples across refills, skip invalidated rows, and hear shared motion changes in every mix without retaining the mixes.
- Motion lanes hold an arc’s first value through its stagger and wait for a positive-weight read before initializing a subject.

- GPU folds preserve small full-weight multipliers, exact stagger starts, and spring release positions. Coast settling uses the release velocity, and near-critical overdamped springs remain stable.
- Ordered GPU colors convert role intermediates through their stored layers and report layer overflow in development.
- GPU timing data releases its buffers when the subject list changes and skips uploads for CPU-only voices. Tween curve lengths share generated runners, and custom keyframe interpolation stays on the CPU.

- Tape replay preserves grouped read phases, rebase holds, separate frames at the same timestamp, and saved stagger branches. Grouped calls refuse seeks.
- Unsubscribing duplicate listeners preserves the order of the surviving registrations.

- Arc marks track scheduled fades, reached boundaries, and reduced motion. Reversing arcs finish at their start, and arcs accept only their own parts.
- Mark lookups follow voice turnarounds and nested span fits. Rewinding releases discarded score index entries.
- A dropped mix keeps its stop frame available to project and can still convert times it reached before reversing. Inspecting it leaves its inputs unsubscribed.
- Closing a debug listing preserves playback wakeups. The tape records touches before their wake callbacks and preserves the fade options originally passed to `mute`.
- Blends keep role tags, preflight each member’s axis weights, and refuse paging descriptors.
- Vector role blends resolve heading averages and replacement members together. Wide vector values require each member’s full stored width.
- Springs on mixed vector spaces settle straight axes consistently across member orders and include rotations in the combined length.

- The playground shows cyclic groups and their children on the score with ownership errors.

- Playground edge edits reject display links that would lose a named mark or join.

- The playground score omits hatch edits on motion clips, which do not freeze.

- A playground span’s skipped count no longer labels a child already sought to its end as skipped.

- The playground score omits the pass body of a voice whose target excludes every subject.

- Grouping a playground score clip preserves the placement anchors that already refer to it.

- The playground edits vector glide bounds and reopens drafts with invalid bounds for correction.

- An invalid wave phase shows a playground patch error and leaves other voices playable.

- When the mixer rejects a playground blend member, every omitted member shows an error.

- An invalid playground blend member leaves its name available to members that pass validation.

- The playground keeps complete characters when truncating an exported filename.
- GPU twin checks wait for a visible contribution, release staging buffers on close, and let retired runners be collected.

- A GPU fold starts a registered subject’s clock even for a spring with zero weight.

- Seeking back between GPU frames restores the earlier subject meeting or drop.

- GPU target and stagger answers honor CPU reads made before a fold. Dropping or unregistering a subject releases its answer while preserving answers for subjects still registered.

- GPU weight signals advance their sample times only when a fold is submitted.

- GPU fold callbacks follow the same mix mutation rules as CPU reads.

- A failed GPU readback can be retried on the same output.

- GPU reads resolve to null if folding fails, clearing the subjects releases readiness, and device loss releases buffers and kernels without destroying resources on the lost device.

- Repeat probes use the same catch-up gap for a step, but recompute a function patch when its
  weight changes. Checking rest keeps the weight the last probe reported.
- Fixed steps resume after the last reduced-motion advance. Paused seek rebuilds retain only
  reachable send markers and the preceding seed.
- Delayed retargets under a remap carry the measured speed when their track starts moving.

- Reentrant probes preserve each subject's own lane selection and contribution record.
- Reused pose arrays keep replacement colors independent and leave channel rests untouched.
- A stock channel with customized fold callbacks uses those callbacks. Standalone folds refuse
  channels with a rest and no scale, as mixes do.
- Bound cues use `BoundSpec` and reject target predicates because the subject is already fixed.

- Fade deadlines require a whole-voice fade at rest. Subject fades reject scheduled times and deadlines.

- A fade scheduled before the first sync waits for its mix time, even on a pending voice.

- Reversing a manual fade restores a frozen voice immediately.

- A backdated fade whose ramp already ended retires the voice immediately.

- Dropping a subject from retained history leaves a motion now used by another mix alone.

- A drop clears the old subject record before a wake listener can probe it again.

- A subject can fade out while its whole voice is already fading.

- Fading a subject out of a spatially bounded voice removes it from the bound’s read index.

- Projected subject fades stop contributing after the ramp ends, including jump-start easing.

- Subject fades outside a voice’s fixed subject list leave other voices and their motion untouched.

- Dropping or fading a subject releases the patch state left by its last probe.
- Projection assessment reports a fixed-step reconstruction as stepped when the history cannot assign changed host fields to its individual steps.

- A read-ahead projection samples a resting fade before the first taped call of a frame when that call followed the live read.

- A taped pause in read-ahead projections leaves voices waiting on future host-time starts.

- Reading a saved frame reuses the sample already produced by a patch that kept state in that frame.

- Read-ahead projections sample kept state at known marks, preserve the previous sample time, and ignore marks from dropped mixes.

- Projection assessment accounts for replayed owner weights and ignores channels blocked by weight bands.

- Traces preserve exact breakpoint values and loop resets, including on epoch clocks.
- Trace fade fits preserve short easing changes and use the mix's clamped weight.
- Tracing past history leaves live stagger answers untouched. Live traces reuse recorded targets
  and release projection snapshots after each channel read.
- Traces sample custom easing bends when the fit cannot distinguish their shapes.
- Color and ink interpolation clamp negative coverage to transparency on CPU and WebGPU.

- Ink drift settles once at release using the hue-space velocity it will actually use.

- Ink members in packed vectors move around the hue, keeping their chroma between opposite hues.

- Retargeting an ink spring during a coverage overshoot preserves position and velocity.

- An ink spring with two transparent ends keeps the color introduced by a coverage kick.

- Folding directly into a four-component ink value preserves its chroma and coverage.

- Document all four components returned by `oklab()`, including coverage.

- Document how lighten and darken scale the source before comparing it with the backdrop.

- Color factories reject vector sum rules and accept scalar sum rules for color averaging.

- Shader helpers and locals can share names with generated scalar bindings and table lookups without changing which values a voice reads.

- Shader table lookup rewriting preserves helper names with Unicode prefixes.

- Shader patches preserve fields on author-defined structs that share names with runner inputs.

- Shader patch CPU callbacks report which parameter or table they read without a declaration.

- Reordering wave or keyframe channels reuses the same GPU runner.

- Shader patches fold each output channel once when their declared write lists overlap.
- A second whole-voice fade leaves an already scheduled fade in place.
- A current-frame motion read waits for the subject's first probe.
- A staggered motion stays unlanded while a known subject waits to start.
- TypeScript distinguishes owner handles from ordinary voice handles and reserves fade deadlines
  for rest fades.
- Driver checks share unchanged prefixes of cumulative logs nested inside an output.

- Clearing a cumulative log no longer expands every previous driver output into a full copy.

- Driver call checks retain enough history for changes in playback speed made by the call.

- Driver checks still compare output after consecutive seeks when the destination is the last paused frame.

- Driver checks compare the output drawn immediately after scrubbing back.

- Driver checks use the scene’s declared output kind for pause comparisons. Declare cumulative output with `output: 'log'`.

- Driver size checks catch sustained growth even when a driver keeps only a few samples per window.

- Driver checks create a short-history run only for scenes that provide a size measurement.

- Driver parity checks put the driver behind a second named mix on the shared transport.

- Driver checks call the driver’s optional teardown after closing its mix.

- Driver check diagnostics distinguish non-finite numbers from null.
- Bookers deliver late hits crossed just before a voice ramp reversed.

- Seeking an owner back through a child’s reversing ramp restores the incoming half immediately.

- A fade at rest finishes when its last subject is dropped.

- A forward seek on a reversing span settles children reached at their exact ends and preserves the span’s reverse rate in history.

- History projections keep a subject’s refreshed host fields separate from other subjects’ reads.

- Touching one subject leaves a newly cued voice’s target selection until its first read.

- Placing or moving subjects refreshes spatial finder results and blend weights while the clock is paused or between syncs.

- Paused mixes without history discard announcements when their host-time booking window expires.

- Voices anchored to a mark announced before the clock starts now begin on the first sync.

- Transport drops take effect at their replayed host time and keep the dropped mix’s played time
  through the drop. Seeking to the drop frame restores that mix and makes the drop replayable.
- Transport drops stop input wakes and bookings, a moving bare clock wakes after its last mix
  leaves, and one wake listener dropping its mix no longer skips the next listener.
- Transport clock queries invert a bare reverse clock, and a mix cannot join it while it reverses.
  A driven clock stays awake across a rebase, and the newest rate wins over a sleeping edit.
- Transport sync replays calls at repeated host timestamps and releases dropped mixes when paused
  history expires. Rewinding over a sleeping voice edit leaves the restored clock in place.
- Sampled traces retain both sides of a known jump at the end of the window.

- A mix dropped from a transport retains the timestamp and frame number it had on removal.
- Custom channel copy methods keep their receiver when making poses. Pulling an array from an
  undeclared-width channel explains how to give the array a width with `vec`.
- Anchors to the end of a named, layered show cue follow its last layer to finish.

- Shows reject nonfinite numeric parameters, identifying the cue and parameter path.
- A placement query that inherits its voice's score finds host announcements only on its own mix.
- TypeScript rejects anchors with multiple selectors and arcs with a freeze setting.
- Angle motion takes the short route in vectors containing channels without a rest value.

- Tape replay starts zero-start children of backward owners, wakes sleeping cues, and restores blend membership.

- Sync releases canceled future cues when they occupy most of the due queue.

- Motion replacements preserve loans for staggered subjects, inherit velocity from unprobed donors, and skip subjects whose fades have ended.

- A replacement keeps its owner live across a handoff and removes quiet children carrying the replaced tag.

- Nested reads preserve the outer subject’s patch setting, and history restores state kept in nested initializers.

- Fixed steps report elapsed time and pass using the clock at each step’s timestamp.

- Historical motion reads respect the frame when a sleeping change woke and reuse the recorded duration of a retargeted tween.

- Mark listings report missing archived announcements and return them after preparation. Idle mixes release surplus announcement endpoints as frames age out.

- If a history revive or unpack throws, a prepared restore can be retried without changing the live mix.

- Stored history accepts boolean and other keyed subjects, and releases the keys of collected object subjects.

- Paged clock history preserves both edges of a rebase hold.

- History stores preserve multiple departures and their step records when a subject leaves the same voice more than once in a frame.

- Paged history can be prepared by frame number, and a missing frame reports a typed `HistoryMiss`. A seek keeps pending loads of older frames and rejects loads it invalidates.

- A paged seek preserves historical marks and restores all motion reads from the first retained frame.
- Pending GPU kernel builds survive cache turnover, and a failed build can keep folding with a compiled stand-in.

- GPU-created mixes expose their GPU side when registered and after closing. A refused close preserves the side.

- GPU registration releases previous subjects immediately, and shader fields can read numeric prototype accessors.

- GPU buffer growth uses both device limits and retains four-byte binding alignment.

- `checkPatch` reads endless patches at phase zero and keeps checking after a thrown sample.
  It detects subject descriptor and shared buffer changes, checks clone data and motion kit
  compatibility, and leaves a fresh motion available for a replacement cue. Its standalone
  `setting.keep` reports recursive initialization.

- Shows leave endless cues at phase zero with a bare ease, retain cues that inherit freeze after,
  and give only the first matching layered voice the cue's name. Kind voices may leave their
  score undefined, and show playback refuses replacements before cueing them.
- A show returns an owner handle with the owner fade options and tears down a failed show when
  its engine refuses to attach the cue handles.
- WebGPU stand-in shaders give CPU callbacks elapsed sample time, skip inherited output fields,
  and accept one-axis angle vectors. Unsupported state initializers run only during a CPU probe.
- WebGPU retries use the current motion rows, hold incoming motion at its first frame, and keep
  folding eligible channels when a motion has no reachable subjects or a narrower kernel fits.
- A subject field upload that fails leaves due motion changes pending for retry.
- Stateful voices retain their stagger origin through clock compaction and nested reverse
  playback. Frozen state reaches the actual cutoff through keep-state seeks, clock changes,
  and pauses at the edge.
- Projections retain a nested owner's fade origin. Descendant fades follow restored owner
  clocks, and remapped marks follow the direction of the enclosing owners.

- A motion's `read` types its value and velocity as `Widen<V>`, plain numbers on the same axes as
  `V`, where it promised the literal types `V` was given, which a value mid-flight is not.
- `spring`, `glide`, and `tween` accept only a channel whose type holds what they move
  (`ChannelFor`): a number channel for a number, an array channel for one per axis. A scalar spring
  left on a channel since made a vector is a type error, where `cue` refused it at run time.
- An object `Easing` is one form: `{ ...preset, steps: 4 }` over a preset with `linear` points is a
  type error, where the steps were ignored. Code that told the forms apart with `'bezier' in e` now
  checks `e.bezier !== undefined`.
- Under `stepMs`, a patch's `step` is called on the patch, so a `step` method reading `this` works
  there as it does without a fixed interval, where it threw.
- `patch` requires `state` where the state type excludes undefined (`PatchState`), where leaving it
  out typechecked and the first frame read a state never made.
- A `Keyframe`'s fields are read-only, so editing a built `keys` patch's stops, which it would not
  play while a copy of it would, is a type error.
- A function patch's `velocity` returns each channel's own shape: a number for a channel holding a
  number, an array for the rest, where either typechecked on any channel.
- A watched frame's pull records only the part of each column the pull wrote, where it copied the
  whole array, so a reused buffer's tail from an earlier, longer pull showed as written.
- `Pulled.columns` and `Pulled.axes` type a channel's entry as possibly undefined, since a pull
  that named no array for a channel records none, whatever the consumer's compiler options.
- A watched frame's `Probed.pose` is typed `Cloned<O>`, the plain data a structured clone holds,
  where it promised the methods of a channel value that is a class instance, which the copy lacks.
- A weight `Signal` is handed a `Setting<unknown, H>`, since its setting is its voice's and holds
  the patch's state, where it promised `Setting<void, H>`. `Setting`'s state type defaults to
  `unknown` to match, so a signal written with a bare `Setting` parameter still typechecks.

## 1.9.1

### Fixed

- Two `keys` stops at one phase jump there again: the patch arrives at the first and leaves from
  the last, as before 1.9.0. 1.9.0 kept only the last, which left no way to write a jump.

## 1.9.0

### Breaking

- Show kinds must use tags for routing. `play` refuses a score specified by a kind's voice.
- `kit` and `mix` refuse a channel named for a property every object inherits, such as `toString`,
  `constructor` or `__proto__`. Such a channel never folded correctly: a pose or delta read by its
  name finds `Object.prototype`'s.
- A callback the mix runs inside a read (a patch, channel function, easing, motion parameter,
  weight signal, `within`, `target`, `stagger` or `reduce`) may read its mix but not change it. A
  call that changes the mix or its transport from one, such as `cue`, `drop`, `sync`, `rate` or a
  handle's `fade`, throws `blits: cannot <call> inside a patch, easing or signal`. `onWake`,
  `onSeek`, `Mix.call`'s `fn` and a booker's `take` run between reads and are unchanged. A motion
  patch's own `to`, `push` and `set` change every mix it plays on, and throw while one is read. A
  sync's own calls to such callbacks count as a read too (a patch's `pack` as a record pages out),
  and so do `inert` asking whether a motion landed and a seek's `unpack` of a record it brings back.
- Numbers are checked where they are given, with a `RangeError` worded
  `blits: <constructor> <option> must be <rule>, got <value>`. Newly refused: a `patch`, `keys` or
  `wave` duration that is NaN or below 0; a `keys` stop `at` outside 0..1; a `wave` `cycles` or
  `depth` that is not finite, or a `phase` outside 0..1; a `slew` or `lag` `riseMs` or `fallMs`
  below 0 or NaN, a `from` that is not finite, and a `lag` `floor` below 0; a `gate` band whose `on`
  is NaN or whose `off` is above `on`; a `level` that starts at a number that is not finite; and
  `sum`, `mul` or `max` `bounds` with a NaN or a min above the max. The refusals `spring`, `glide`,
  `tween`, `solveSpring`, `scale`, `curve` and `cue` already made take the same wording, and
  `scale`'s is a `RangeError` now. A number that arrives each frame or each retarget (a patch's
  output, a signal's reading, an easing's answer, a motion's `to`, `set` or `push`, `level.set`, a
  `place` coordinate) is not checked: NaN in gives NaN or another wrong number out, and nothing is
  owed after. So `scale` with equal ends reads a NaN input as 0 rather than NaN, and a voice laned
  while its `around` ball's `x` is NaN no longer makes lanes fill again.

### Added

- MixOptions accepts `listed: false` for mixes that stay out of the debug registry.

- Mix outlines include a span child’s earliest placement when specified.

- Mix registry entries report whether a debugger holds their transport clock.

- Watched pull records report the width of their columns.

### Fixed

- Frozen owned patches step to the latest backward stagger crossing and keep state through the
  actual time of a seek past their end. Crossings use the child's rate writes even after the owner
  has rewound over them.

- Clock searches find both legs of a reversing ramp and the edge an owner reaches first on a remap plateau. A leaf remap no longer changes its voice's clock direction.
- Backdated span fades and anchors read the clocks that ran at their marks. Owned fade origins survive compaction before the first probe, and frozen state stops stepping at the correct edge after a pause or keep-state seek.

- Owned fades keep their established origins through clock compaction. Frozen subjects step to crossings on the clocks that ran, including keep-state owner seeks and changes to reverse speed.
- Reversing owners reach the far edge of a remap plateau first, and rewinding across an owned ramp’s turn preserves the ramp itself.
- Paged motion stretches retain out-of-order retargets when a history store returns the minimum required records.

- A show cue that has started keeps the duration set by `length` when its start anchor moves.

- GPU shader fields refresh after `mix.touch`. A stand-in that cannot host its voices leaves pending motion changes for the next fold.
- An any join can take a known start despite a member waiting on itself. Rewinding restores the answers an unfinished join had learned by that frame.
- Booking refuses nonfinite or negative lookahead. Driver checks detect emissions into rolling logs while paused and retain independent copies of shared output bytes.

- Quaternion half-turns keep the same arc under equivalent endpoint signs, and a tween easing callback can read another rotation without changing its arc. Angle tweens and keyframes agree at a half-turn, and angle channels reject nonfinite turns.

- GPU timing keeps short fades smooth after long delays, packs signed zero delays together, and releases retired staging buffers even when every channel stays on the CPU.

- GPU motion preserves short retargets after long staggers by packing each release relative to its own delayed clock.

- GPU motion updates every occurrence of a registered subject, refreshes first stretches after drops, and retries pending retargets after a failed frame.
- Motion fills skip silent and NaN weights before sampling. Crowd rows sharing a patch all refresh after a change, and retired rows release their seats and cached laws.

- Lane fills retry failures, respect per-subject fades and bounds, and avoid evaluating muted keys. Packed keys refresh easing and preserve custom numeric interpolation.

- Crowd motion signals use the previous read's time. Crowd fills see retargets made by earlier voices and queue each changed stretch once.

- Nested probes and failed first folds preserve the voices read by later probes. Lane fills refresh after a callback changes a level, and mixes release expired queued voices even without probes.

- Blend validation identifies the rejected member and refuses spans that schedule alternatives separately. GPU blending keeps authored roles separate from generated blend roles.
- Fading voices that have yet to start still seek and ramp from their scheduled start. An owner rewinding over a child seek restores the previous child clock.
- Voice handles honor inherited option getters. A rejected fade or rise leaves history-free readback available, and a paged-out voice keeps its last reported rate.
- Motion handle reads honor subject restrictions. Cue and handle weights reject nonfinite scalar values.

- Cues use the subjects their iterable yields, including sparse arrays and custom iterators. Mixes release collected object subjects even when the rest of their subjects are primitive keys.

- Paged state stays with the correct subject life when the subject is dropped and probed again in the same frame.

- Restoring paged history skips collected object subjects instead of reviving them as their storage keys.

- Tape branches retain their own call timing, and bounded tapes release stamp metadata when they evict calls.

- Replay and debugger stepping use the recorded host-time step for jumps and rebases.

- An owned patch that freezes after playback steps to the end again after its owner reverses and resumes forward.

- Anchors before an owner opens resolve on its extended clock. Children can start on remap plateaus, and writing a new rate drops superseded changes.

- Validate paged seeks before consuming prepared history, and restore each paged announcement once.
- Retiring voices release watched weight balls and update lane eligibility. Pulls retry failed bound searches and see position updates within the same frame.

- Pulls preserve row order across overlapping columns, accept inherited output getters, and keep nested reads and mid-pull drops from overwriting their results or retarget history.
- Retargeted keys preserve their incoming speed when the channel interpolates nonlinearly.

- Copying a keys patch uses the same stop snapshot as the original, even if the author edits the input list.

- Keyed voices interpolate through the receiving mix’s kit unless `lerpBy` overrides it. A patch kit still interpolates standalone samples.

- Keyframe option callbacks type numeric channel names as strings, matching the names they receive.

- Mutating a standalone keyframe sample’s array leaves later samples and playback intact.

- For repeated keyframe phases, the last stop for each channel wins throughout playback.

- Standalone keyframe reads return a channel named `__proto__` as an own property.

- Sparse keyframes ignore inherited properties when reading channel stops.

- Spatial mutators reject calls made after a transport drops the mix.

- Seeking back preserves the last lane qualification shown by a mix outline.

- Mix outlines read placement getters and omit unrelated host data from anchors.

- Paging a retired motion voice saves its own runs when a later voice reuses the patch.

- Released motion runs page under the mix and voice that released them, even after a patch has been cued again.

- Motion stretches release expired paused frames while retaining the stretch needed before the pause.

- Released motion runs page under the mix and voice that released them, even after a patch has been cued again.

- Paging a departed subject retains the step sends its restored life already delivered.

- The stretch paging cache releases object subjects when their host has no other reference to them.

- A motion revived into the gone list can page further subject releases under its voice id.

- Revived voices keep their explicit spatial bounds when a history store brings them back.

- A revived spring or glide uses the same quaternion, angle, or other channel geometry it used before paging.

- A motion can commit its queued changes after revival from an immutable history store.

- Restoring a paged voice accepts immutable control logs from a history store.

- A numbered seek meets a subject afresh if its unstepped state was initialized in a later paused frame.

- Seeking to a paused frame restores only the fade-to-rest decisions made by that frame.

- A frame created by rewinding keeps the owner’s waiting children when it is itself restored.

- Repeated owner seeks release expired leap records while the transport is paused.

- A numbered seek restores the rate from its own frame when several frames share a host timestamp.

- A paused host rate write is applied before a rewind and no longer leaks into the restored frame.

- If moving a mix throws during the final frame of a forward seek, all mixes return to the preceding frame.

- A failed taped seek restores the replay watermark and discards time accumulated by abandoned jumps.

- Seeking by number to the current frame leaves future calls on the active run in jump mode.
- Lane roles preserve repeated angle votes, mixed vector folds, and full color stacks. A bounded first member keeps its group’s folding order.
- Probe outputs keep distinct channel arrays and preserve one-axis vector shape. Probe history preserves present `NaN` values, empty vectors, and mutable snapshots containing callbacks or maps.

- Departed voice marks remain available to next anchors through a transport frame and throughout history's reach. Rewinding discards departures from later frames, and inherited properties cannot answer as marks.
- Large subject groups share and release their index entries correctly. Expiring gone voices preserves subject order and avoids repeatedly shifting retained history.
- Fling releases pointer capture when a gesture ends and recovers from a missed release. It reads current bounds while dragging, follows inward motion from beyond an edge, and holds a dragged spring at the pointer. A spring can take a `home` target on release.
- The velocity tracker preserves sub-millisecond intervals in epoch timestamps. Fling and the tracker reject nonfinite scales and sample times.
- Mixes agree with their transport at the last sync after a rebase. Dropped mixes keep their clock at the drop time and reject new bookers.
- Hit booking finds the crossing time when a backward child runs under a backward owner.

- History restores reverse-frozen voices. Paused children stay quiet at their start edge, pending voices freeze on their first frame until sought with a handle, and reversing ramps stay hidden before reaching their passes.

- Seeking restores a span child’s earlier skip state and discards subject departures recorded after a parked cue.

- Custom patches can declare numeric channel keys and fold into the corresponding kit channels.

- History restores nested setting.keep values to the owners that initialized them.

- GPU eligibility leaves a weight signal’s state initializer for the CPU to run once per subject.

- A GPU weight signal continues from the subjects the CPU probed while its channel was on the CPU.

- Dropping a subject clears its GPU weight timing while its registered peers keep theirs.

- GPU weight signals count their first step from the same origin as the CPU while a voice fades back through its start.

- Unregistering all GPU subjects releases their per-subject weight records.
- Motion previews use the subject's clock for first-read changes and apply sleeping changes after others booked for the wake. Backdated changes preserve historical stretches, survive retry after a callback fails, and keep changes queued by release callbacks.
- Interpolating a bright additive pose preserves its light intensity when a later weight dims it.
- A numbered seek meets a subject afresh if its unstepped state was initialized in a later paused frame.

- Reusing a color pose in a blend mode with the opposite encoding preserves the represented layer color.

- Hard Mix renders opaque white over black as white on the CPU and GPU.

- A positive subnormal coverage keeps its color finite when folded into a blend layer.

- A layer whose final opacity rounds to zero leaves room for the next ordered layer.

- Color readers reject a malformed ordered pose before iterating through its layers.

- Ordered blend rules reject layer capacities whose poses cannot fit in a JavaScript array.

- Ordered colors retain the layer capacity chosen by another installed copy of blits.

- High-power norm folds keep representable results when the unscaled powers would overflow or underflow.

- A fully weighted min contribution keeps its value even when its top bound is much larger.
- Motion previews use the subject's clock for first-read changes and apply sleeping changes after others booked for the wake. Backdated changes preserve historical stretches, survive retry after a callback fails, and keep changes queued by release callbacks.
- Departed voice marks remain available to next anchors through a transport frame and throughout history's reach. Rewinding discards departures from later frames, and inherited properties cannot answer as marks.
- Large subject groups share and release their index entries correctly. Expiring gone voices preserves subject order and avoids repeatedly shifting retained history.
- Fling releases pointer capture when a gesture ends and recovers from a missed release. It reads current bounds while dragging, follows inward motion from beyond an edge, and holds a dragged spring at the pointer. A spring can take a `home` target on release.
- The velocity tracker preserves sub-millisecond intervals in epoch timestamps. Fling and the tracker reject nonfinite scales and sample times.
- Mixes agree with their transport at the last sync after a rebase. Dropped mixes keep their clock at the drop time and reject new bookers.

- Owners cued by a span’s wake listener stay ordinary owners, and a blend’s stagger callback can cue an unrelated voice without changing its weight.

- Input changes do not call wake listeners during a sync, and muting wakes listeners after every voice has been muted.
- Motion previews use the subject's clock for first-read changes and apply sleeping changes after others booked for the wake. Backdated changes preserve historical stretches, survive retry after a callback fails, and keep changes queued by release callbacks.
- WebGPU rebases large stagger delays to preserve the start and phase of nearby subjects. A stagger whose delay spread exceeds 2^24 ms stays on the CPU.

- A GPU weight signal is multiplied by its voice’s weight before narrowing to f32, preserving small but representable contributions.

- Children folded on the GPU see changes to an owner’s input weight within the same frame.

- GPU eligibility leaves a weight signal’s state initializer for the CPU to run once per subject.

- A GPU weight signal continues from the subjects the CPU probed while its channel was on the CPU.

- Dropping a subject clears its GPU weight timing while its registered peers keep theirs.

- GPU weight signals count their first step from the same origin as the CPU while a voice fades back through its start.

- Unregistering all GPU subjects releases their per-subject weight records.

- Ramp clocks find shallow, reversing, and stopping crossings at the times they actually read them. Rebasing before a scheduled ramp preserves its start, and backward loops read the start of an exact pass.
- Rising after a backdated fade keeps the fade-in weight at the point where it stopped.
- Frozen voices keep their original step cutoff across rate changes and keep-state seeks. A seek that rebuilds state discards older backward crossings.
- Child fades keep their own start times when an owner starts backward or pauses.
- WebGPU keyframes preserve angle direction, long easings, and equivalent stock kits. The CPU takes over when a packed stop, spring, or wave loses essential precision, and large wave cycles retain their starting phase.
- An incoming arc motion contributes its starting value throughout the lead-in to its blend. Releasing an arc after seeking back places its exit at the new boundary.
- Rewinding releases score membership for mixes that no longer have any voices or departures on the score.
- A probe keeps visiting later shared voices when a patch unshares an earlier one.

- A subject’s mix releases role-band entries for roles that have retired.

- A role turns off a rest-less channel when all its members stop writing that channel.

- Active role members keep their fold order when their bound or a fade at rest leaves them silent.

- A role member with a NaN weight stays silent without dropping other members’ contributions.

- Nested probes leave already gathered keyframe values intact when the outer mix folds a role.

- A failed role fold releases its axis marks so the next probe can fold whole vectors normally.

- Flat numeric roles average finite alternatives without overflowing an intermediate weighted sum.

- Hue-space springs and glides preserve release velocity at neutral or transparent starts, and custom easing can sample another color motion without changing a tween's endpoints.

- Hue interpolation preserves authored endpoints and keeps hue motion on ink channels from another loaded copy. Neutral sRGB colors contribute no hue to an ink pose.
- The stress cue desk can scrub in the panel, counts follows when they start, and compares its reference on the same frame without retaining every fixture reading. Mid-fade tests press during a fade, BACK keeps its crossfade, and fixture bars fit narrow canvases.
- The site explainers keep controls visible in forced colors, let touch users scroll past timelines, and expose the live report badge only when it appears.
- A `Mix.call` callback cannot sync its own transport. Rate writes in recorded callbacks change the recorded pace even while a host drive is active. Wake listeners run after the callback is recorded.
- Cues in recorded callbacks count from the wake time of the mix they affect, including other mixes sharing the transport.
- Tape replay preserves each call's read phase and keeps early and late calls in the same frame during projection. Nested tape replay preserves the outer projection.
- A rest-less channel turns off when its weight falls below the band even if the patch omits the channel on that frame.


- Typed-array channels clamp to representable values inside their bounds and reject ranges that the array cannot represent.

- Standalone folds reject an in-place channel whose class-instance rest cannot be copied.

- Rest checks compare copied plain objects and cyclic arrays without mistaking them for activity.

- An unchanged infinite numeric rest reports as at rest.

- Folding rest-less typed-array channels copies the values before clamping, leaving the caller’s contributions intact.

- The vector channel type preserves every length in a union of supported lengths.

- Multiplicative channels preserve small nonzero factors at full weight.

- Numeric interpolation returns the exact endpoints and stays finite between finite stops even when their difference overflows.

- The playground can wire timing links across owners on a named score, and a host announcement can break a timing cycle. Invalid group weights record a fault and fold as zero. A blend selector that fails to compile marks every omitted member.

- The playground timing graph follows placement clocks and waits for queries and joins to resolve. Score links preserve multiline IDs and meet fade marks at their visible boundaries.
- A failed callback during restoration leaves the subject eligible for restoration on its next read.

- Seeking repeatedly at a paused mix time restores subject records from the correct numbered frame.

- Dropping value-keyed subjects after a rewind releases their restoration entries.

- A rewind releases discarded subject records once no subject needs them to restore its state.

- Deleting a subject in a later projection stage preserves the records that earlier stages would actually read.

- A failed store write while paging departed subjects can be retried without losing later departures.

- Dropping a plotted subject before the first sync frees its index and no longer prevents later drops from expiring.

- Projected drops hide NaN subject keys and preserve position lookups through large batches of drops.

- Reading back before a drop restores the position of a subject keyed by NaN.
- DevTools keeps its selection when a document finishes loading, clears the panel during reconnection, and reports when a history reload is canceled. The history button shows the fallback applied by the current document.
- Spans fit against their initial seek and observed child stagger, place empty child spans, and preserve rate changes made through child handles.

- Instant spill jumps a child past an occupied queue without removing a nested span from the layout or waiting for a floor beyond the budget.

- Span fitting handles sub-millisecond budgets, paused children running together, and unlimited overrun without producing invalid times.
- A blend selector reads a shared setting on the mix clock without a member’s pass or patch state.

- Blends fold independently of authored roles with the same displayed name.

- Reversing a fade preserves the current weight, clears completed rest handovers, and restores the voice's automatic exit schedule. A NaN fade time is rejected.

- Subject fades respect a whole-voice fade, survive drops in history, and stay out of projected frames read before they began.

- Cues dropped from a bound subject's stagger callback leave with the binding.

- Replacements with a future start are refused before the first sync. Projected replacements keep borrowed velocities in the projection.

- Projected subject drops preserve the earlier stages' poses.
- A composite spring with a length threshold settles its straight axes together across rotation members.

- Vectors preserve nested member widths, angles, rotations, and compact ink values through folding and motion. Mixed roles average headings circularly, custom scaling keeps its channel, and invalid vector widths are refused before allocation.

- Preserve a pending stagger until its first probe, ask again after a drop or tape fork, and release expired answers and retired shared motions. A shared motion keeps its clock when another voice still plays it.
- The scheduler releases retired batches and old fades after replacements, and stops revisiting frozen voices once their rate ramps have finished.

- Handle writes replay with their original options and in the same order as writes from onWake listeners. Parked motion handles ignore writes, retired handles read undefined, and a pending ramp reports its initial rate.

- Cues keep their target when the caller reuses a spec. Future replacements are refused before the old voice is affected, and a child waits at its exact start on a backward-running owner.

- A `within` finder is read once per live frame and skips invalid indices. Nested probes and
  projections do not overwrite another read's finder result.
- Bounded diagnostics use current pass and target information, share scratch state within one
  subject's check, and report invalid indices independently of clipping.
- Bounded voices release dropped subject records even when they always use the general fold path.

- Projected spatial signals read the positions and drops at the projected frame.

- Spatial weights respect the positions of the mix that created them, clamp easing output to
  the signal range, and handle shared dependencies consistently.
- A negative `within` radius excludes every subject on all fold paths.
- A stepped tween lands when its final plateau begins and reports the time to that plateau.

- A motion handle with a change waiting reports zero time to land even when another subject is drifting indefinitely.

- Motion handles report landing from the stretch playing now, including after a rewind or reversal, and ignore subjects outside the voice.

- Tween stretches created before the cue take the short route when later played on an angle channel.

- A rejected cue leaves the running motion’s channel configuration intact.

- Reintroduced subjects start with their own velocity, and a retained motion no longer holds released subjects through borrowed velocity.

- A trace and its projection use the same initial tween stretch, even when its duration is supplied by a callback.

- A failed first motion initialization allows a corrected retry with a different axis count.

- A tween’s duration callback can initialize another subject without changing whether the first subject reads as a scalar or an array.

- Reading another motion inside an easing cannot replace the outer motion’s position or velocity.

- Motion reads inside a custom easing preserve the outer tween’s velocity calculation.
- Shared function patches preserve each subject's frame gap when touched or projected, and keep state saved on the first call from a lane.

- Dropping a subject releases its waiting patch state and updates the shared voice's count for fading at rest.

- Target answers already seen by a voice remain consistent in trace plans and when seeking through history.

- A failed subject callback keeps its lane number available for retry or drop. Cues made during a callback appear on the next read.

- Retired voices release successor records when chains relink and no longer retain their patch state through the chain change log.
- Paged history keeps a frame's step rebuild marker and the early and late versions of its voice controls.

- Paged announcements preserve combined name and tag queries and the marks a retained frame
  can still resolve after a rewind. Replaying announcements reads them through the replay's clock.
- A failed store write leaves transport frames, rate changes, and announcements in memory for retry.

- Prepared history includes records paged during a store load, rejects NaN times, and
  discards in-flight results when a seek cuts the future.
- Numbered frames paged at the memory boundary can be prepared and read at that boundary.

- CPU probes take fresh subject answers after GPU fallback, a drop, device loss, or a backward seek that restores earlier records.

- Tiny positive signal weights commit motion changes consistently with a CPU probe, even when the shader rounds them to zero.

- A backward seek no longer uses GPU subject meetings or drops from frames after the seek target.

- Re-registering subjects keeps dropped and newly added subjects unheld until a new fold meets them.

- A faded-out subject no longer takes its motion clock from an earlier GPU fold.

- Voices removed from the GPU fold no longer consume the buffer budget for unrelated channels.

- GPU folding keeps channels on the CPU when an earlier role member would be missing and change the layer order.

- Finite stagger delays that overflow GPU floats now fall back to the CPU.

- Voices fading to rest use CPU reads so settled subjects can retire and stay retired.

- A bounded glide released outside springs back when its coast would only approach the edge.

- Spring and coast landing estimates stay finite with very large displacements, very small
  settle thresholds, and slow overdamped motion.

- Speed-settled coasts preserve finite displacement and use the combined speed even when its
  initial length overflows. A zero speed threshold keeps moving runs exact.
- Solved coasts preserve the release position, and trajectories with no finite landing keep
  reporting that at Infinity.

- Spring sampling preserves the release velocity at extreme damping and handles finite frequencies
  and roots without overflowing intermediate ratios. Zero-stiffness springs with an unrepresentably
  long time constant drift.
- Debugger inspection reads initial and detached mixes without changing which subjects the mix has met.
- Watchers receive the current frame at a valid seek boundary and let go of subjects from discarded frames or detached mixes.
- Queued debugger seeks to paged frames keep their target time if another seek removes the frame number.
- Paused debugger holds do not grow frame history while bookers or unresolved placements are waiting.
- Debugger holds settle a pending rebase on entry, step through replayed clock changes, and protect their clocks and tapes during held syncs.
- Read-ahead projections settle fades at rest in the paused frame where they would have settled live.

- Projection assessments leave out uncertainty from voices whose weight band blocked their contribution.

- Backward projections without history reject voices driven by live weight inputs or declared host fields.

- Read-ahead projections complete pending forward seeks on reversed owners in the same order as a sync.

- A nested projection during tape replay reads forward from the live mix without blocking the outer replay.

- Projected slew and lag use the mix’s last wake time, including across read-ahead stages.

- Backward projections sample reduced motion when requested, including changes made since the last sync.

- Read-ahead steps for a delayed subject count from its updated start after a clock change.

- A role stays switched on across projection stages until its weight falls below the off threshold.

- Read-ahead stages retain the live pose history used by cues that start from the current pose.

- A numbered projection keeps showing the frame that was read even when a handle changes during that frame.

- Projecting a sleeping mix leaves its live cue controls intact.

- Probe history releases copied values after drop, seek, and collection, and preserves mixed-type tuples.
- Pull history reuses repeated reads, forgets dropped subjects, and preserves vector shape, special channel names, and channels cleared by a later pull.
- Pull preserves earlier rows when lane slots move and reads later rows from chains updated during the call.
- Pull follows custom array iterators and reads the mix time after consuming an iterable.
- Each pull keeps its own output buffers, including when a subject iterator makes a nested pull.
- Traces preserve short changes in piecewise-linear easing and fall back to the grid when an opaque easing cannot be fitted.

- A trace and subsequent play use the same stagger answer for a subject they have yet to meet.

- Large constant channel offsets no longer hide smaller fitted bends or erase jumps beside them.

- Traces keep requested grid samples even when they lie within a microsecond of a window endpoint.

- A trace only a few representable times wide samples them directly instead of dividing by a zero-width interval.

- Traces report the projected value at the start even when it differs from the first stretch’s interior.

- A trace of one time reports its projected value as exact, regardless of channel interpolation.

- Keeping a trace no longer keeps its object subjects alive.

- A trace samples heavily stepped easing on the grid once its breakpoint budget is exceeded.

- Traces fall back to the grid when loop pass indices are too large to enumerate safely.

- Traces preserve loop boundaries before pass zero when a beginless loop turns forward.

- Returned trace bends keep their original shape when the voice’s rate changes.

- Traces of remapped voices sample the projected curve instead of marking an unmapped line exact.

- Motion history under an owner retains stretches reached by rewinds. Owner weight signals restore
  their historical state, and frozen children finish stepping at their clock crossings.

- Retargets use their remapped speed and the last two numeric samples for each channel. A whole
  turn contributes no tangent, and probes before the first sync no longer seed retargets.

- A bounded voice keeps its role's position at weight zero and can settle once its subjects leave
  the bound. Rest checks ignore unknown channels, omit settled role members, and stay consistent
  until the frame or inputs change.
- Fixed steps read their own elapsed time and pass. Seek catch-up preserves state held through
  `setting.keep`, and nested reads preserve the outer patch's event attribution.
- Allow separately declared void-returning book callbacks when no cancellation is needed.

- Reject mixed kind and arc cue options in TypeScript, including cues assigned from variables.

- Reject an owner remap on ArcSpec at typecheck time. Arc parts still accept remaps.

- Document the finite-number requirement for serialized show parameters.

- Clarify that a kind cue’s requested end limits playback and a finite patch can finish sooner.

- Explain that the role lane reason can come from the voice itself when it plays a motion.

- Clarify that an arc’s in mark also waits for its own fade-in.

- Clarify how remapped passes contribute to the duration of an arc’s parts.

- Clarify that a retimed booking is taken again only once its new time enters the booking window.

- Clarify that hit offsets must fit the pass after remapping.

- Clarify which unresolved placement anchors keep a voice pending.

- Clarify which clock numeric placement uses for top-level and owned voices.

- Explain when score queries match siblings and how a named score reaches across owners and mixes.

- Clarify that an arc’s coast marks the end of its hold, while its played promise follows the exit.

- Watched frames keep each read at its original time and avoid duplicate deliveries from reentrant reads.
- Watched pulls use the outputs and subjects the mix read and snapshot typed arrays without invoking their species.
- Watched frames report the latest host sync timestamp during a hold.
- A dropped mix without history reports its own final frame when watched.
- Watch registry listeners receive nested changes in order across copies of Blits on the same page.
- A debugger move stops if a frame watcher releases its hold before the step or seek begins.
- Changing a shared debugger hold’s rate wakes every remaining mix even if a wake callback drops another mix.
- Paused debugger holds keep their clock finite even across very large host timestamp gaps.
- A debugger hold can step a taped mix forward even while its own rate is zero.
- A rate requested while the mix sleeps survives debugger seeks and takes effect when the hold is released.
- A debugger hold defers each live driver call, including the voices it cues and the clock changes it makes, until release.
- Keep GPU hue interpolation on the authored side of the antipode without shifting either keyframe.

- Interpolate reusable folded free-blend colors on WebGPU without mixing their tags into coverage.

- Reuse folded free-blend color poses as weighted layers on WebGPU.

- Prevent a rounded staggered phase from advancing the GPU pass one sample early.

- Return phase and pass zero for staggered GPU shaders with an infinite duration.

- Match CPU role averaging for two GPU angles pointing in opposite directions.

- Preserve GPU tween start and end values when subtracting their endpoints would lose precision or overflow.

- Keep near-critically damped GPU springs finite when their two roots round to the same f32.

- Keep representable GPU norm results finite even when the unscaled powers overflow.

- Preserve small full-weight values when a GPU minimum has a large rest value.

- Fold angles on the CPU when their turn is too small to survive f32 conversion.

- Match the CPU hard-mix threshold for GPU inputs immediately below it.

- Document how to avoid double-encoding sRGB in the WebGPU compositing helpers.

- Very large finite ball radii use scaled distance tests for indexed queries, direct probes, and distance weights.
- Spatial queries exclude nonfinite positions on every axis, even after a move or in an unbounded ball.
- Grid queries and rings include points accepted at rounded distance boundaries.
- Spatial queries still find finite positions when the span of a plot exceeds the numeric range.
- Custom affine tween easing can sample another affine motion without changing the tween’s endpoints.
- Affine tweens between same-handed transforms keep their scales through a rotation.
- Affine motion takes the same direction as channel interpolation on exact half turns.
- An affine spring preserves the supplied x-axis velocity when released from a flattened transform.
- Affine motion keeps finite angular rates for very small nonzero scales.
- Motion velocity and trace comparisons distinguish a change to infinity from repeated identical values.
- Reordering opposite angles within a role keeps the same blend direction.
- Angle channels preserve the remainder of large finite angles and angles using tiny turns.
- Span children keep their initial seek. Timed whole-voice fades work with an explicit undefined
  subject, and function patch reads skip excluded or uninitialized subjects.

- History revivers accept host-typed voice specs. Owner handles and span specs reject unsupported
  fade and remap options at compile time.

- Clock conversion uses retained history for past timestamps and mix times, including under reverse playback.
- Closing a GPU mix releases its registered subjects and per-frame host allocations.
- GPU shader fallbacks account for their channel masks before binding the values buffer.
- GPU admission counts staggered fade curves against the device’s values buffer limit.
- When a shader fallback needs state or sends an event, unrelated channels can keep folding on the GPU.
- GPU shader fallbacks check the device’s per-subject buffer limit before allocating rows or calling patches.
- While a GPU shader compiles, its JavaScript fallback samples only reached, audible subjects and receives their effective weight.
- GPU motion patches initialize only the subjects their voices reach.
- GPU motion patches release their mirrors when the mix stops folding on the GPU.
- GPU shader subject fields that are omitted upload as zero, including names inherited from Object.prototype.
- Expired subject records page out as history advances, even when nobody else leaves the voice.

- Numbered reads retain their own input samples while paused. Repeated syncs at the same timestamp
  and paused changes to controls, bands, and host fields no longer accumulate expired history.

- Historical motion projections exclude later backdated changes, apply waiting changes when read,
  and release IDs only visited in projections.

- History restores preserve packed values across repeated loads and pass an explicitly packed
  `undefined` back to the patch's unpack hook.

- Host history records changes to structured values such as dates and maps, signed zero, and
  prototype-named fields.
- Traces accept numeric channel keys, include jumps at the window end, preserve small jumps, and
  count both window endpoints toward the grid point limit.

- Mix subject key and label callbacks are typed to receive the mix's subject. Blend specs disallow
  replacements.
- Kits reject symbol channel names, and cues reject channels with a rest and no scaling operation.
- New poses initialize their channel rests. In-place folds no longer mutate nested array rests.

- Debugger snapshots retain shared channel values and read each ordinary output getter once.
- Driver checks catch events emitted on the first paused frame, even in nested logs, and
  preserve array holes and named fields in their comparisons.
- Driver size checks measure steady growth after the history window fills at slow rates,
  without reading driver output during the measurement.
- Driver checks accept scene accessors and follow the actual frame or branch reached by a seek.
- Arc fades keep the part they interrupted, including after pausing, and settle as played when
  their natural end comes first or ties the fade.
- Arc marks honor a fade or retirement, list each part’s scheduled end, and allow time for
  the enter when placing an anchored in mark.
- Retiming a voice preserves inner marks already reached. Retiming or placing an owner refreshes
  indexed child marks, including those of children still in history.
- Fade-in marks account for natural fade-out and time spent paused during a reversed fade.
- Sibling mixes leave a dropped mix’s announcements out of their mark listings.
- A copied wave with new depth channels must declare them in writes before it can be cued.

- A wave skips a channel whose optional depth is undefined.

- Child marks on an owner’s remap land at the start of a final plateau.

- Owner remaps reject backwards segments in easing data even when they fall between the samples used to check function easings.

- A CSS linear easing holds the first output before a doubled first stop, in both the CPU and GPU implementations.

- Bézier easings near a vertical tangent reach the requested progress on CPU and GPU.

- Retargeting distinguishes steep linear easings from small jumps at their start.

- Unknown easing names such as constructor are rejected when the easing is built.

- A tween that later overshoots does not report landed when its easing first crosses the goal.

- Stepped tweens report zero velocity instead of a spike next to a jump.

- Retrying a tween sample after an easing throws evaluates the easing again.

- A stepped remap no longer lends a velocity spike beside a jump.

- Untimed velocity reads find the latest frame of function patches looping backward at negative voice times.

- A function patch’s velocity method receives its patch as its receiver.

- A function patch’s value and velocity callbacks share state initialized by keep during the same explicit read.

- Function-patch velocity follows a remap’s elapsed time even when the patch’s phase is clamped.

- A function patch’s velocity is zero from the exact moment its final freeze starts.

- Function-patch handles can read the held first frame at negative voice times.

- An anchor can still find a departed child after its owner seeks or pauses, and no longer finds a
  voice whose cue was erased by a history seek.
- Future-only anchor candidates are released when their marks pass, and names and tags containing
  separators remain distinct.
- History releases old motion runs during playback, including during pause, and paging a retired
  voice keeps the release history of a shared patch still playing.
- A seek from a history store distinguishes paused frames when looking up retired voices, puts
  same-frame stretches back in the life they belonged to, and restores stagger answers and pending
  start anchors.
- A seek queued by the host while the debugger holds the clock lands at the earliest reachable time if its target has expired when the hold ends.

- A GPU kernel can run shader patches whose private helpers use the same names.

- Shader table calls accept template constructors, trailing commas, and surrounding comments.

- Offsetting a staggered GPU voice near the integer pass limit no longer wraps its pass index.

- GPU fallback reasons identify channels a failed or still-compiling kernel leaves on the CPU.

- While a GPU kernel compiles, a smaller stand-in can run if a larger one cannot fit
  the voices it needs to host.

- A GPU stand-in keeps a role in voice order when one member writes only channels on the CPU.

- While a GPU kernel compiles, a stand-in is ranked by its actual CPU work.

- Retired shaders no longer widen later GPU kernels or prevent them from compiling. A mix
  keeps only its recent kernels, and GPU readiness follows the kernel for the current frame.

- Stock GPU runner layouts can be collected with their mixes.

- GPU kernel readiness reports the original compilation error even if the device cannot
  retrieve shader diagnostics.

- A GPU voice warns once for each distinct reason it stays on the CPU.

- A shader patch uses the same scalar parameters in its JS and WGSL paths, including zero
  defaults and values supplied by getters.

- GPU shader fields can have whitespace around their member access dots.
- The debugger recognizes subjects read before a mix’s first sync, even without an active watch.

- Watchers receive a pending frame even if its mix leaves the transport before the next sync.

- A paused debugger hold no longer grows history on idle syncs at the same clock reading.

- The debugger can hold a mix whose tape adapter is frozen.

- A mix that resumes forward playback while held carries its new rate into the live clock.

- A debugger hold reports an unsupported reverse rate when the host sets it.

- Seeking to an unprepared paged frame throws immediately while a debugger holds the mix.

- Debugger snapshots keep the bytes they first read before another property changes the buffer.

- Folds get independent copies of typed arrays, including views backed by shared memory.

- Driver checks compare the keys and lengths of outputs and handle cycles and matching NaN values.

- Debugger snapshots keep sparse array slots and custom array properties, and skip inherited fields.
- A one-shot still ends if a rate ramp takes it past its exit and then reverses between syncs.

- An owner’s weightOf returns the last weight used for the subject without reading its signal.

- A scheduled fade before a pending voice’s start begins at the requested time.

- A nested probe no longer gives the outer patch’s newly kept state to the inner subject.

- Touch refreshes a subject’s delta even if the patch has just stopped sharing its records.

- Reading a declared host field again after touch updates the stored value for that frame.

- Touch starts a new tape branch after seeking back, like other host changes.

- Passing an explicit undefined subject to touch invalidates only that subject.

- After a shorter plot replaces a larger one, spatial queries find newly positioned subjects.

- A subject placed past the plotted list has no position until it is given one.

- A finder uses the new plot’s subject indices immediately, including before the next sync.

- Replacing a plot releases the old subject registrations even when the same objects stay live.

- A mix with in-memory history releases dropped subjects and their positions once it can no longer seek to them.

- A handle seek reports held state when a motion rebuild depends on an owner’s external weight input.

- Seeking an owner running backward to a child’s exact start leaves the child pending.

- Lanes retain history when the mix inherits it from a shared transport.

- A voice that freezes only at its entrance still leaves at its natural end when a later fade is set.

- A seek back from a history store finds every motion stretch where changes made in two frames
  land in time order between each other, where the store could keep only the last of a frame's.
- A read back to the earliest frame memory keeps shows a motion subject as that frame did, where a
  change queued after the frame's read could already be in force.
- A seek back from a history store replays every push or set made to one subject in one frame at
  one time, where it kept only the first.
- A motion subject numbered 0 and dropped as `-0`, or the reverse, is one subject to a read or seek
  back across the drop, as it is to play.
- A voice a history store pages out takes with it what it still kept in memory: subjects it
  released and not yet paged, subjects changed and never read, the steps it has sent, and its
  band state frame by frame, so a seek back from the store plays them as they were. A subject
  released twice in one frame keeps both runs in the store, where the second overwrote the first.
- A seek to between a paged voice's end and the later frame that found it had ended needs that
  voice from the store, throwing `HistoryMiss` where `prepare` did not load it.
- A history store whose `page` throws while a mix lets go of gone voices leaves the mix's gone
  voices whole: each it did not page stays once, where one could be lost and another listed twice.
- A seek no longer leaves a voice back in play holding every voice that named the same thousand or
  more subjects and is gone, which kept them from being collected.
- Dropping a numeric or string subject no voice names no longer leaves it held by the mix while
  any voice naming thousands of subjects plays.
- An anchor to voices that have left a mix without history answers as it would with them still in
  history: `first` and `last` pick by cue order, not the order they left; `earliest`, `latest` and
  `next` see every mark, not only those of the first and last to leave; a query on a name and a tag
  together finds a voice no single name or tag kept; a query naming a score still finds a child
  whose owner has left; and a child's mark follows its owner's clock when that clock's rate changes.
- A mix without history lets go of what it kept of an owner's children when that owner leaves in
  the same frame as its own owner, where it kept them for good.
- An explicit `read` or a `project` shows a motion change still waiting as the next live read will
  apply it: a change made in a sleep and one timed before its wake apply in time order; one set
  before the stretch playing at that time shows, as does one set before the motion starts; and one
  no read has stamped is kept beside a later change a seek back replays.
- A motion change that lands before one already played, in a mix keeping history, releases each
  later change again from where the earlier one leaves the subject, as queuing them in order does,
  where the later ones kept starting from the motion it replaced.
- A seek back takes out a motion change made after it even where the change was set at a time before
  every stretch the motion kept, where the change stayed in the run.
- A motion's `to`, `set`, or `push` given a time of NaN throws a `RangeError`, where it queued a
  change that a live read and a projection disagreed on and that could leave the subject at NaN.
- A motion change refused for having the wrong number of axes leaves a subject faded out of its
  voice faded out, where it brought the subject back before throwing.
- A motion change whose release throws, as a `tween` whose per-subject `ms` answers 0 does, stays
  queued, so a later read releases it once the callback answers again, where every later read threw.
- A change on a motion whose custom easing reads another patch's pending change starts from where
  its own motion stood, where the nested read could swap in that other patch's position.
- A reflecting `glide` whose `bounds` is a per-subject function asks it once per release, so the
  rest it heads for and the edges it turns back at come from the same answer, where a function
  answering differently each time could leave it never landing.
- A motion on a `vec` holding an `ink` member beside a `quat` turns the `quat` on its sphere and
  moves the `ink` member's numbers straight, where the `ink` member made the whole `vec` move
  straight and the rotation leave the sphere.
- `solveSpring`'s run stays landed once `at` has found it landed, where its settle test could read
  it moving again a moment later, and its `landsIn` gives the time it lands at rather than a bound
  short of it, worked out from the distance left rather than a rounded sample.
- `solveSpring` stops a drift's axes within settle at release, as a cued drift does, where it kept
  them moving.
- A coast (a `glide`, or a `spring` with no stiffness) reports the speed it was released at even
  where its rest rounds to its start, as far from 0 it can, where it reported 0.
- A `glide` with `edge: 'stop'` and `settle: 0` lands once its edge stops it, where it never
  reported landed.
- An undamped `spring` that never comes within its settle answers `landsIn` with Infinity, where one
  swinging or orbiting with little enough energy answered 0.
- A spring or glide settled by `settleBy: 'length'` measures its distance and speed without squaring
  each axis: very large or very small values no longer overflow to an infinite wait, land early on a
  distance that underflowed, or place a speed-settled coast's samples away from its rest, and a
  coast over very many axes no longer throws.
- A strongly overdamped `spring` keeps its slow decay, where its slower rate could round to 0 and
  leave it standing short of its target for good.
- A `spring` whose stiffness and mass multiply past the range of a double, or below it, keeps its
  damping ratio, where it could solve a critically damped spring as an undamped one.
- A `slew`, `lag` or `gate` weighting voices in two mixes on their own clocks keeps what it
  notes for `inert` per mix: one mix waking no longer stalls the follower in the other, and one
  mix's read no longer lets the other sleep while its follower is still moving.
- A `slew` or `lag` with `from` keeps its mix from going `inert` on the frame it first meets a
  subject away from its input, where the mix could sleep with that subject stuck at `from`.
- A `slew` or `lag` that follows at once, or reads an infinite `dt` as under reduced motion,
  takes its input on a second read at the same mix time, as while the clock is paused, where it
  kept the value it read first.
- A `slew` or `lag` whose input reads NaN for a while takes its input again once it reads a
  number, where it stayed NaN for good.
- `lag` with `floor: 0` keeps the exact curve's tail across a long step, where it could land on
  its input early.
- A `gate` switches on an input changed while its mix's clock is paused, where it waited for mix
  time to move.
- A mix with a fade booked for later (`fade({ at })`) on a frozen or held voice no longer goes
  `inert` before the fade begins, where a sleeping frame loop never ran it.
- A mix closed while asleep on a signal weight stops waiting for its inputs, so a later change no
  longer wakes it, and mixes dropped while asleep no longer pile up until some input changes.
- A `mix.blend` no longer holds on to a subject after `drop`, which kept a dropped object from
  being collected.
- A `mix.blend` on lanes whose signal reads NaN calls it once per subject and frame, as for any
  other reading, where each member after the first called it again.
- A mix asleep on a signal weight wakes only for a change reported by an input under its own
  weights, where any `level` set or `input` touched anywhere woke every sleeping mix, and kept it
  from going `inert` again that frame.
- A `mix.blend` lets go of a member once it retires, with its records for every subject, where
  the members still playing kept it alive; a seek that brings the member back puts it back in.
- A `mix.blend` whose signal keeps state shares only that state among its members: a patch
  keeping state of its own keeps it per member, where two members playing it shared one, and a
  member whose patch kept state first still takes the signal's over, where it started the signal
  afresh when it took over.
- A paused mix weighted by a signal goes `inert` once its frames have read an input changed while
  it was paused, where it stayed awake for good.
- `atRest` asked by a patch while another subject's `atRest` folds no longer overwrites that
  subject's pose.
- `atRest` after a probe in the same frame answers for the pose that probe gave where lanes serve
  the subject too, where an input changed since could make it answer for a newer fill.
- A `mix.blend` probed again after its signal's input reports a change in the same frame reads
  the input afresh, lanes on or off, where it kept the shares it read first.
- A projection probed from inside another projection's read leaves the outer read's context as
  it found it, where the outer read went on as a live one and could commit motion state.
- `scale` with a `curve` holds 0 at and below `from` and 1 at and above `to`, and keeps NaN, where
  a stepped or custom curve used to move an end or answer for NaN. A range wider than the largest
  number, such as -1e308 to 1e308, no longer reads NaN at its top half.
- A booker takes late, within its `late`, the hits a voice played before it ended and the marks
  announced before a sync that came after them, where a stalled frame used to drop both because the
  mix let go of the voice and the mark before its bookers ran.
- A rate change on a mix without history keeps the earlier marks of voices still playing, and of
  announced marks, at the host times they fell at, where `marks` used to list them as though the new
  rate had always held.
- A mix with history reads its clock as standing still across the hold a `rebase` puts in, where a
  read back inside it ran on and then jumped back where the clock resumed.
- A booker books a hit a voice crosses before a ramp through rate 0 turns its clock back, where it
  judged how far the clock went by where it stood at the end of the window and missed the hit.
- A booker books the marks that come after a seek once the host clock restarts from an earlier
  timestamp, where every mark before the old seek timestamp was ignored.
- An unsubscribe returned by a ticker's `after` takes off only the registration it came from, so
  calling it twice no longer removes a second registration of the same callback.
- A remove returned by a ticker's `add` undoes only the registration it came from, where calling it
  again after the mix was added anew removed the new registration.
- A ticker capped by `fps` starts its grid again when its clock goes back, as a reset `now` does,
  where it skipped every frame, or waited out the old grid under a timer, until the clock caught up.
- A ticker given a `raf` but no `caf` runs no frame it asked for before `stop`, where that frame
  still synced its mixes, and a `wake` before it came started a second frame loop.
- A ticker on a timer with its own `now` reads that clock once a frame, where it read it twice and
  synced to the second reading.
- A ticker given `grain: 'timer'` runs on a timer even when its options also carry a `raf`, where
  the `raf` used to win.
- A booker books the hits of a patch whose duration is `Infinity`, where it used to skip them at
  every sync.
- A booked hit or mark whose time came at a sync, but which a rate change since put after that sync,
  is canceled and booked again at its new time, where the stale booking used to stand and the item
  was never booked where it now falls.
- A booking handed to `take` at the outside clock's now, because the clock had already passed the
  time predicted for it, is treated as played, where a later shift in the smoothed prediction used
  to cancel it and take it a second time.
- A `take` that cancels its own booker or seeks the mix has the booking it returns canceled where
  that booking lies ahead, and the sync takes no more of the batch it was handing out, where the
  returned booking used to play after teardown and a seek went on taking items from the timeline it
  left.
- A booker whose `take` returned a cancel that throws goes on: `cancel()` still retracts every other
  booking and lets go of the mix, and a sync whose retraction threw finishes, where it used to leave
  items queued that the next sync took twice.
- Copying a record that holds many objects, as `checkDriver` does a driver's log each frame, finds
  an object met twice by lookup rather than a scan of every one met, so it no longer slows with the
  square of their number.
- A rate an `onSeek` listener sets while a debugger hold seeks waits for the hold's free, as any
  other host call during a hold does, where it used to take effect at once and go unrecorded.
- A debugger hold's `step` and `seek` hand a watcher the frame read before them, as a sync does,
  where it used to wait for the next sync or read.
- Taking a debugger hold calls each held mix's `onWake` listeners, as the hold's rate and its free
  do, where it used to call only the transport's.
- A debugger's `hold` through the entry of a mix dropped from its transport throws, where it used to
  pause the other mixes there and leave the dropped one out.
- A debugger's `read` of a mix dropped from its transport reads it at the time it stopped, where it
  used to throw.
- A registry change a listener raises while hearing another, such as closing a mix it was just told
  of, reaches every listener after that one, so none hears a mix gone before it is added.
- A registry listener's stop, called again after the same callback subscribed anew, no longer takes
  off the new subscription.
- A watched mix dropped from a shared transport and collected without its watch stopped lets go of
  the transport, which used to keep running the debugger's sync wrapper every frame.
- Probing a watched mix into an object with a property that throws when read no longer throws: the
  watcher's copy leaves that property out.
- A read a watcher makes while handed a frame lands in the next frame it hands over, where the read
  that handed the frame over used to overwrite it; and the subjects a mix lists as recently read
  keep the frame before's when a sync hands over a frame without moving to the next.
- A watcher gets each event as `drain` gave it, where a host that changed the drained record before
  the next sync used to change the watcher's too.
- A watched `pull` of an array records its subjects by index, as `pull` reads them, where an array
  with an iterator of its own used to pair the columns with the wrong subjects or throw.
- Two watches of one mix with the same callback are each their own: stopping one no longer stops the
  other.
- A watched mix synced at a time that is not a finite number throws before handing its watchers the
  frame, which used to reach them ahead of the next sync that lands.
- `DriverMixOptions` says to pass `transport` in place of `history` when it is set, as a mix given
  both throws, where it used to say to pass the options on as they are.
- `checkDriver` closes every mix its scene made once it is done, so a debugger listing the registry
  is told each is gone rather than holding them.
- `checkDriver` makes the call that starts a new future right at the frame it seeks back to, and
  makes it a taped call that does nothing rather than a mark, so a short scene no longer plays the
  driver's own call again before branching, and a driver that reads marks no longer sees one only in
  the branch run.
- `checkDriver` seeks back to a frame by its number, so a scene whose checked frames share one mix
  time, as a paused one's do, lands on the frame it compares against rather than the last at that
  time.
- `checkDriver` counts what a driver keeps once three seconds of mix time have played, not three
  seconds of frames, so a bounded driver at a slow rate is no longer reported as growing, and plays
  at least as many frames again before counting a second time, so a short scene keeping an entry
  every frame no longer passes.
- `checkDriver`'s rebase check plays on to the last frame of the straight run and leaves out the
  sync that resumes, which moves the mix clock nothing, so it no longer skips the scene's last frame
  or rejects a driver putting out what that sync itself put out.
- `checkDriver` catches a driver whose log of all it put out gains an entry on the first frame at
  rate 0, which it used to take as what the paused driver holds.
- `checkDriver` keeps a driver's output once a run where it is a log each frame extends, where it
  used to keep a copy of the whole log every frame and could run out of memory over a long scene.
- `checkDriver` compares a scene on a shared transport against a run alone that keeps the same
  history, where a fast scene used to be compared against one keeping only a minute, and a driver
  reading `history.ms` was reported as differing on a transport.
- `checkDriver` copies an output it cannot clone, such as one holding a proxy, key by key, where it
  used to keep the live object and so miss every change to it.
- `checkDriver` reports a driver that throws a value with no string conversion, such as
  `Object.create(null)`, where it used to throw a `TypeError` of its own.
- A read ahead through a frame whose read fell between its calls reads the frame before the calls
  made after the read, so a voice cued and faded at rest after it is not taken out there, where the
  read ahead took it out.
- A call made in the frame a `rebase` resumed on replays after a seek back at the mix time it was
  made at, and the clock keeps the step the rebase held, where both read a held step later.
- `assess` reports a fixed-step voice read back on a mix with `maxDt` as `stepped`, as a seek there
  does, where it reported `exact` though the cap skipped steps.
- `assess` marks a channel `held` only where a doubtful voice gave it a value in that read, where it
  marked every channel the voice declares in `writes`.
- A read back leaves out a subject fade requested after the frame it reads, where reduced motion
  turned on since could drop the subject from a frame that showed it.
- A read of a numbered frame shows a voice faded out with `over: 0` after that frame was read, where
  it left the voice out.
- A read of a numbered frame leaves out a voice cued in that frame after it was read, where the
  voice showed in it.
- A read back with no history to a time before a mix was dropped from its transport throws, as one
  before any other change does, where it read the transport without the dropped mix.
- A `Mix.call` callback that syncs or seeks its own mix is made once when a seek back plays past it,
  where the nested sync made it again, up to exhausting the stack.
- A `Mix.call` labeled `jump` replays after a seek back at its own time, where it replayed as a
  seek's jump and moved the clock a held step on.
- A read ahead across a taped rate change stops at a start pinned to host time where the new rate
  puts it, so a signal weight that keeps state meets the subject there, where it met it only at the
  time read.
- A read ahead past a paused mix clock leaves a voice cued for a later host time waiting, as a seek
  there does, where it started the voice at once.
- A read ahead that ends on a taped call no longer keeps the mixes that call was made on from being
  collected after they are closed.
- A projection read from inside another projection's read, as a patch probing one does, no longer
  leaves the outer read reading the live mix.
- A read back with recorded host fields no longer throws for a field the host gives through a getter
  with no setter.
- A read ahead whose patch throws partway through warming a subject reads the stops it did not
  finish when that subject is asked again, where it skipped straight to the time read.
- A projection read across known events no longer holds on to every object subject it was asked
  about until the projection itself is let go.
- A read ahead made before the first sync stops at each known start and mark on the way, so a signal
  weight that keeps state carries it from there, where it met the subject only at the time read.
- A read back with history to a time before the first frame throws, as one older than the history
  reaches does, where it read the mix as it stands.
- `project` throws a `RangeError` for a time that is not a finite number, as `sync` and `seek` do,
  where a projection to Infinity could hang a mix with `stepMs`.
- A read or seek to a numbered frame whose mix time a later frame shares, with the mix clock held,
  starts a stateful voice from the copy that frame kept, where it took the later frame's.
- A mix that joins a transport inside one of its `onSeek` listeners is no longer told of the seek
  that landed before it joined.
- Calling the function `onSeek` or `onWake` answers a second time no longer takes off
  another registration of the same listener.
- A rate written inside `Mix.call` acts as one written outside it: a negative rate on a mix without
  a tape throws, and one on a taped mix drives, where it used to install a running-back pace
  directly.
- A development error about something blits already warned about is reported, where the earlier
  warning used to silence it.
- `checkPatch` compares every own property, symbol-keyed and nonenumerable ones included, an
  array's length, a regular expression's pattern and flags, 0 against -0, and which parts of a
  value are one object held in two places, so a change to any of them is no longer missed.
- `checkPatch` copies a Node `Buffer` on the subject rather than viewing its bytes, keeps a `Map`
  or `Set` subclass's prototype, and takes a class instance whose own field covers an inherited
  getter, where it used to miss a changed byte, flag an unchanged subclass, or throw.
- `checkPatch` sees a clone that shares anything of its state: a map key, a view's bytes, a
  symbol-keyed object, or a mutable object behind a frozen one.
- `checkPatch` takes its copy of the subject before calling anything and compares it after the last
  call, so a change `state()` makes, or one made only in the last runs, is reported, as
  `at(), step() or state() changed the subject`.
- `checkPatch` sees a `state()` that hands every subject the same nested object, not only the same
  state, and compares two runs' states as each landed, before the second could change the first.
- `checkPatch` calls `step` as a method of its patch, as a mix does, so a `step` that reads `this`
  no longer throws.
- `checkPatch` reads `at` with a timestamp running on from the last step through the pass, where it
  read every phase at timestamp 0, and reads a patch with no duration at phase 0 only, as a mix does.
- `checkPatch` names a channel outside `writes` that only its second read writes, or that is keyed by
  a symbol, and reports an `at` that gives `null` or another non-object rather than throwing.
- `play` refuses a cue or piece whose length is negative or not finite before calling any kind,
  where a kind earlier in the show had already been called and its voices cued.
- `play` refuses an arc cue whose parts are all empty, as it does one with none, where it used to
  leave an open arc that never played.
- `play` tells a mix's `onWake` listeners of a show once every cue of it is in place, where a
  listener on a quiet mix heard of the show's owner alone.
- On a transport whose rate changes, a voice anchored to a pinned voice in a mix joined after its
  own is placed against that voice's start as the new rate puts it, rather than starting at its old
  start.
- A voice anchored to a span child is placed in the same sync as the child's `earliest` floor
  places it, rather than one sync later.
- A long-lived owner no longer keeps a record of every finished child's coast: without history it
  keeps the latest, and with it only those a seek back can still reach.
- A voice anchored to a `next` mark starts from that mark, partway in, when a frame passes it,
  rather than moving on to the mark after.
- A voice waiting on an anchor that names a score no longer keeps every mix it read on that score
  after the mix is dropped from its transport.
- A query naming a score no longer hides a mix's forgotten voices on that score from later queries
  after it found none of its own name there.
- An anchor on a voice that has left, under history, reads its `in` and `end` marks under reduced
  motion as it is now, so a follower anchored before the setting changed lands where a fresh one
  does.
- A voice faded before the first sync, while its anchor has no answer yet, leaves at once rather
  than staying in the mix, fading, for good. A subject faded out of such a voice leaves it at once
  too, rather than showing for good.
- A child that a paused clock never reaches, under an owner running back, has no marks rather than
  one at the outer owner's anchor.
- An anchored voice whose target is still in the mix but has no time for the mark now waits again,
  rather than keeping where the target last put it: a pending voice whose query now picks a voice
  not yet placed, a fade out anchored to a voice that paused before its end, and a member of an
  `all` join whose target paused. A start given in host time that a ramp to rest never reaches
  waits too. Only a target that has left keeps the time it last gave.
- An `all` join keeps each member's answer even while an earlier member is unknown, so it no longer
  waits for good once an announced member has passed. An `any` join waits while a member is a host
  time a paused mix may yet reach earlier, and bounds a nested `all` that is still unknown by its
  latest member rather than its earliest.
- A cue's check for a placement that waits on itself refuses only what can never be placed. It
  takes a voice whose own name an announced mark answers, a query whose tag or channel the voice
  lacks, a loop through a voice whose start or out is already fixed, and a `next`, `earliest` or
  `latest` query, or an `any` join, that has a way out of the loop. It now refuses a child that
  waits on its plain owner's end, and no longer lets another mix's forgotten voice answer a query
  that names no score.
- `mix.blend` refuses a blend whose member's placement waits on itself before it cues any member,
  where it used to leave the members before that one cued and waiting.
- `checkDriver` keeps a copy of each frame's output, so a driver whose `output()` returns one
  object it rewrites in place is compared frame by frame rather than flagged on its first frame.
- `checkDriver` seeks back to the mix time a frame played at, so a scene whose mix runs at a rate
  other than 1 is no longer flagged for landing where its rate took it, and keeps history for as long
  as the run plays, so a `frames` count past a minute no longer seeks out of reach.
- `checkDriver` plays a scene that does not restore to the end after its seek back, so a throw past
  the first frame that differs is reported.
- `checkDriver` counts what a driver keeps only once three seconds have played, so a short run's
  `frames` no longer reads history filling up as a leak.
- `checkDriver` reports a scene that throws when made for its taped-call check, as it does for its
  other checks, rather than throwing, and makes one scene fewer.
- `checkDriver`'s first run of a scene's `call` makes it between the sync and the driver's frame
  work, where a replay makes it, so a driver whose frame reads what the call set is no longer
  flagged a frame early.
- `checkDriver` reports a tape that keeps no old future for `switchBranch` to go back to, which it
  used to pass where the call changed nothing it compared.
- `checkDriver` shows a `bigint` or cyclic output in the problem it reports, where it used to report
  that the check itself threw.
- `checkDriver` throws a `RangeError` for a `frames` that is not a whole number above 0, where an
  infinite one played forever.
- A hold whose waking the host answers by closing the mix is freed, where it used to throw later
  and leave the transport held.
- A held mix's `sync` refuses a host time that is not a finite number with the `RangeError` an
  unheld one throws; it used to ignore `NaN`, and lose the hold's place on `Infinity`.
- A held mix's `seek({ frame })` seeks the frame named at the call, even where the host changes
  that object's `frame` before the hold is freed.
- A host's `seek` on a held mix that could not seek at all, as one without history, throws at the
  call, as it does unheld, rather than later from the hold's `free`.
- A watched pose holding something that cannot be copied, such as a function, still has its other
  values copied, so changing an array in it after the read no longer changes what the watcher gets.
- A watched entry's `subjects()` drops a subject the host read once two frames later, and lets go
  of it, even where nothing is read since; it used to keep it until two more frames were read.
- Calling a watcher's stop again no longer stops a later `watch` made with the same callback.
- A watched `drain` of more messages than a call takes arguments hands them to the host, where it
  used to throw after taking them off the queue.
- Watching a mix no longer reads the whole of an iterable `pull` is given: it reads as far as
  `pull` does, one past the room there is, so a long or endless generator throws the capacity error
  as it does unwatched.
- A watcher that stops watching when a host read hands it the last frame, as one after a seek
  does, no longer makes that `probe` or `pull` throw.
- A watcher that drops its own mix from a shared transport no longer keeps the next mix's watcher
  from getting its frame at that sync.
- A `watched()` entry kept after its mix closes throws from `watch` and `hold`, which used to
  swap the mix's methods back in with nothing left to put them back.
- A `watched()` listener that throws no longer stops a mix being made or closed, or the listeners
  after it hearing of it; its error is thrown on a later microtask.
- What history keeps of a pose is copied as `structuredClone` copies it: a getter in it runs once,
  even beside a `Date` or typed array, an array element hidden from enumeration is left out, and two
  properties sharing an object still share it where a getter between them copies something itself.
- A Node `Buffer` channel value copied before a custom fold writes into it gets bytes of its own,
  rather than sharing the original's, and a `DataView` from another realm, such as an iframe, is
  copied rather than throwing.
- A retarget, set, or push made while a mix slept, and read before the sync that ends the sleep,
  now lands at that sync in time order with a change timed before it, where the earlier-timed
  change used to replace it.
- A retarget made while a mix slept, which a seek back then took back before the mix woke, plays
  again from the time it was made, rather than from a time worked out from where the seek landed.
- Reading ahead of a mix asleep with a fade of one subject waiting no longer moves that fade's
  start to the time read, so it counts from the sync that wakes the mix.
- Under history with a tape, calls made in two frames at one host time stay apart, so a seek back
  to the earlier frame no longer leaves the later frame's calls applied; and after the tape lets
  go of old calls, the first one it keeps plays again no sooner than it was made.
- Pruning the tape of a transport under history no longer drops a call stamped at the very next
  host time after the frame it prunes to.
- A mix with a tape and a history window that is rebased again and again no longer keeps a growing
  log of clock changes past what history reaches.
- A transport with no mix whose sync plays a recorded call again at that sync's own time now reads
  that time, where its clock stayed behind.
- `when` on a mix running back answers Infinity for a time behind the earliest one history
  reaches, where the run back stops, rather than a timestamp it never reads that time at.
- A mix running back at a rate below 0 that lands exactly on the earliest time history reaches
  stops there with rate 0, as one that would cross it does, rather than still reporting its
  negative rate.
- `Mix.played` counts a sync that plays forward toward calls still ahead on the tape after a seek
  back, which it used to skip.
- A transport with no mix on it lands a mark announced before its first sync at that sync, where
  it never used to show in `marks`, and lets go of announced marks once history no longer reaches
  them.
- A transport's `marks` no longer lists a mark announced by a mix since dropped from it; a seek
  back to before the drop lists it again.
- Dropping a mix from its transport cancels what its bookers booked ahead, and an input signal it
  was asleep on no longer wakes it.
- A booker's `take` that drops its own mix from a shared transport no longer makes the next mix's
  bookers miss that sync.
- A mix whose drop a sync played again from the tape is no longer left marked as syncing, which
  kept its `onWake` listeners from hearing of a change after a seek put it back.
- A sync repeating the last host time starts a cue made since, where one in a sleep used to wait
  for the next sync that moved the clock.
- A shared transport's `inert` that answers false no longer leaves the mixes it read before the
  first busy one asleep, so a cue on one of them starts at the next sync rather than the one
  after.
- A rate below 0 set on a mix with no tape while it sleeps throws at once, as it does awake,
  rather than from the next sync. A rate set on a shared transport lands at once unless every mix
  on it sleeps, so a mix the host read as inert no longer holds it back while another still plays.
- A rate set while a mix slept lands at the next sync even when it repeats the last host time, no
  longer wakes the mix's `onWake` listeners from inside that sync, and gives way to a rate a
  booker's `take` sets during it.
- An `any` anchor is known as soon as no member still unknown could answer earlier than the
  earliest known one, counting each member's `by`. A show cue with a `length` after an `any` start,
  whose end shifts every member by that length, used to wait for the last member and skip its fade
  out.
- `play` refuses a cue whose kind is only inherited, such as `"toString"`, before it cues anything.
  A kind cue with a numeric `end` before its `start` plays as an instant, as an anchored end
  already did, rather than throwing. An arc cue's empty part, such as `active: []`, counts as no
  part, so the enter holds through the hold rather than ending at it. A show of any number of cues
  finds its longest fade without overflowing the argument limit. `ShowHandle.cues` types an arc
  cue's entry as an `ArcHandle`, so its `release` is reachable without a cast.
- `fling` takes `axis: 'xy'` for a two-axis subject and only `'x'` or `'y'` for a one-axis one, in
  its types and on a press, which throws a `RangeError` before it captures or moves anything; it
  used to send scalar commands to a two-axis glide. A press whose pointer capture fails leaves it
  ready for the next. It samples the pointer only where the followed axis moved, so motion on the
  other axis no longer revives a fling from a pointer held still, and a release past a hard edge
  counts in the velocity. A subject caught farther past an edge than `give` reaches stays where it
  is on a release rather than jumping in. Tearing it down mid-drag releases the pointer capture
  (`PointerTarget` takes an optional `releasePointerCapture`) and lets go at rest. An infinite
  `give` throws instead of holding the subject at `NaN`.
- `track` keeps one sample per time, the latest, so repeated samples at one timestamp no longer
  grow it without bound. It throws a `RangeError` for a sample of another width than the ones it
  holds, which used to read a `NaN` velocity, and for an infinite `ms`, which kept every sample.
- `checkPatch` reads a patch as a mix plays it: one `setting.keep` store runs from `step` to `at`,
  `elapsed` counts through the steps, a channel written as a number in `writes` counts as declared,
  and `pack`/`unpack` round-trip through `structuredClone`, as a history store keeps them, rather
  than JSON. It compares by contents, so it sees a change inside a `Map`, `Set`, `Date` or typed
  array, takes `NaN` as equal to itself, and handles a subject with functions or cycles in it. It
  names a `clone` or `pack` that changes the state it was given and a `clone` that shares a nested
  object with it. A callback that throws is reported as `step() threw: …` (or `at()`, `state()`,
  `clone()`, `pack()`, `unpack()`) instead of escaping, and a `steps` or `stepMs` it cannot run
  throws a `RangeError` before calling the patch.
- A mix held by the debug panel at rate 0 now reads `inert`, so a host's loop sleeps under the
  hold rather than drawing the same frame over and over. Setting the hold's rate, or freeing it,
  wakes the loop.
- A `vec` with a member wider than one axis, such as a `quat`, folds on a lane in place, each plain
  axis by its own arithmetic: keys over 10,000 such vecs read in 0.52 ms a frame on teitou, from
  1.06, and a spring each in 2.29, from 2.84, with the same values.
- An arc given an empty list for a part treats it as a part it lacks, so the part before plays on,
  where the empty part used to take the arc's weight and play nothing.
- An arc part whose patch has no duration, and no `duration` of its own, plays for good as an
  active, held open, and is refused as an enter or an exit, which have to end; it used to last 0 ms,
  so the arc left at once.
- An arc faded before its hold ends plays the part it was in on through the fade and leaves when the
  fade ends, as its `end` mark says; it used to switch to its exit at the hold's end and leave at
  the exit's end, while still fading.
- An arc faded during its exit gives its `end` mark as the earlier of the exit's end and the fade's,
  and leaves then whatever the frame rate, where the mark used to ignore a fade set for later in the
  exit and a frame past both ends used to retire it at the fade's end.
- An arc's `played` settles at the arc's own end, not when its parts have run their passes, so an
  arc faded during its hold after its active ran out settles `false`, where it used to settle `true`
  on the active's last pass.
- An arc held open starts its exit where `release` puts it; the first sync after the cue used to
  start the exit at once, so a release later skipped it as already playing and a time-varying exit
  began partway through.
- `arc` checks every part before it cues any voice, so a refused part throws with nothing of the arc
  left playing, and tells `onWake` listeners once the whole arc is cued; a refused part used to
  leave the owner and the parts before it cued, and a listener used to run before the parts existed.
- Under `history`, an arc keeps a part that has played with it, quiet, until the arc leaves, so a
  `seek` of the arc's handle back into the part plays it again; the part used to leave once it
  played, and the arc showed nothing there.
- `marks` reports an owner's `coast`, `out` and `end` anew once a child is cued under it, retimed,
  or leaves, where it used to keep the times it worked out before the change.
- `marks` moves the marks of an owner's children when the owner's rate changes, where it used to
  report their old times until the next sync.
- An arc part's marks stop where the part leaves the arc: `marks` and anchors no longer see a named
  mark, or a `coast`, that the part's patch would reach only after its `duration` on the arc is
  over.
- `marks` with an upper bound of `Infinity` leaves out a mark the mix clock will never reach, as a
  paused mix's voice's end, as it does for any finite bound; it used to list it at `Infinity`.
- A transport's `marks` returns a window holding hundreds of thousands of one mix's marks, where it
  used to throw a `RangeError` from spreading them into one call.
- A mix whose marks were read once no longer keeps every voice listed then alive after they leave
  and `marks` is not read again.
- A mark placed inside a voice whose patch lasts `Infinity` is listed by `marks` and found by
  anchors, where it used to work out to `NaN` and drop.
- A voice that freezes neither way and runs out before a fade set for later gives its own end as its
  `out` and `end` marks, where it used to give the fade's, though it leaves at its end and the fade
  never begins.
- A voice set to fade out before its fade in is over lists no `in` mark, where it used to list one
  at the end of the fade in, which it never reaches.
- A child whose owner runs back lists no mark placed inside it, as a child running back by its own
  rate does, where it used to list one at the time its owner brings it back to its start.
- A long-lived mix no longer keeps an entry for every score it ever cued a voice on: a score's entry
  goes once the mix is found holding nothing on it.
- A mix that a seek brings back from before its drop is found again by other mixes' score anchors
  for the voices it had let go of under `history`, where they used to skip it.
- Each debugger watcher receives its own frame records, so editing a frame leaves the records
  received by other watchers intact.
- The patch, motion, and debugger API documentation now describes remapped clocks, reduced
  motion, fixed stepping, retargeting, and clock holds as they behave in play.
- GPU readback uses the latest fold when a frame refolds, and keeps a channel's older copy when
  its staging buffers are busy instead of allocating another buffer for each read.
- Editing GPU readback values leaves the source for other reads intact. Closing a GPU mix
  resolves undelivered reads with null, even if the staging buffer had already mapped.
- A GPU channel that temporarily stops folding gets a fresh read when it returns. Reads of
  unavailable channels no longer build up a queue of names.
- A shared GPU device no longer keeps closed mixes alive while it waits to report device loss.
- A GPU fold that fails can be retried in the same frame. Its voices count as seen after a
  successful submission.
- A typed browser WebGPU device can be passed directly to the GPU engine.
- GPU development checks sample every subject in small lists, report non-finite disagreements
  by runner, and retry refused readbacks. They leave live CPU patch state untouched.

## 1.8.2

### Fixed

- Springs and tweens on a rotation (`quat`) or a hue now run in a crowd's batched solve, as plain
  axes do, and a rotation's starting point is worked out once per stretch rather than every frame:
  1,000 springing rotations read in 0.25 ms a frame on teitou, from 0.61, with the same values.
- The mix's own `rate` or `ramp`, set while the host's loop sleeps on `inert`, counts from the next
  sync, as a fade or a voice's rate already did: a pause button that set the rate back to 1 used to
  play the whole time slept at once. `rebase()` is no longer needed with it.
- `project` ahead of a sleeping mix reads a motion's change made in the sleep as counting from the
  time it reads, as it reads a fade, rather than from the last frame.

### Changed

- A mix with `history` may now sleep on a `level`, an `input`, or a `peak`, `share` or `scale` of
  them. A signal with a `slew`, `lag` or `gate` in it still keeps such a mix awake, since a replay
  would step it through the time slept.

## 1.8.1

### Added

- `solveSpring(opts)`: one spring on plain axes, solved with no mix or voice. `at(t, value,
  velocity)` gives where it is and how fast it moves `t` ms after its start, and whether it has
  landed; `landsIn(t)` bounds how long it still has to go. Both match a `spring` cued with the same
  options frame for frame. It is for sampling a motion ahead of time, such as keyframes handed to
  another animation engine.

### Fixed

- `inert` on the `gpu` engine no longer reads true while a voice under an owner, or a staggered
  motion, still moves: the GPU folds them alone, so the CPU, which never met their subjects, read
  them as landed. A host sleeping on it froze them partway, as a tween under an owner run back.
- A spring on a `quat`, alone or as a member of a `vec`, answers `landsIn` with a bound on its
  landing instead of 0, so a host stepping by `landsIn` no longer re-solves it every frame.

## 1.8.0

### Added

- `role(channel)`: a role's fold over flat arrays, with no mix and no clock, for alternatives a
  host keeps in columns and reweighs each frame. It gives what a mix gives for voices in one role
  at those weights, angles meeting at their mean direction. It folds `sum`, `mul`, `max`, `angle`
  and a `vec` of one of them axis by axis, and a channel that folds as a whole, as `quat` does,
  through its own lerp and fold; a channel with a band throws.
- `replaces: tag` on a cue: on each subject the voice names, every earlier voice with that tag
  leaves at the cue, and the voice's `spring` or `glide` starts that subject at the sum of their
  velocities on its channel, added to its own `velocity`. Velocities add axis by axis; a tagged
  voice that is no motion or writes another channel leaves and adds nothing; one reaching other
  subjects too plays on for them. Only a spring or a glide that has met none of its subjects, a
  voice naming its `subjects` and one starting at its cue take it, and a blend refuses it. A
  `stagger` holds a subject's start back at the velocity read at the cue, and a seek that replays
  the cue takes out the same voices at the same speeds. A voice cued in the same moment, before any
  frame has played it, lends the velocity it starts at, unless a `stagger` delays the subject.
- `mix.velocity(subject, { tag, channel? })`: the summed velocity of the voices carrying `tag` on
  that subject at the latest frame, the sum `replaces` would carry, without taking any out. A
  number for a scalar channel, one per axis otherwise; undefined where no voice lends any; without
  `channel`, the one channel those voices move, and a throw where they move several.
- `velocity` on `patch`: `at`'s derivative, in units per second of the patch's own time. A handle's
  `read` (on the patch's first channel), `replaces` and `mix.velocity` then see a function patch's
  speed, turned into voice time by a remap and 0 while frozen. Without it a function patch lends no
  velocity; blits takes no difference of `at` itself.
- A timer, documented under "Waking at a time" on the score page: a voice of a silent patch with no
  duration and `marks: { due: 0 }`, cued with `seek: -ms`. `seek(-ms)` arms it again, `seek(0)`
  makes it due now, `rate = 0` due never, and its rate moves its `due`. Built from what a voice
  already is; nothing new to import.
- `vec(axes)`, a vec with a channel per axis: `vec([sum(), sum(), angle({ turn: 2 * Math.PI })])`
  is a position and a heading, each axis folding, scaling and lerping by its own channel. A spring,
  tween or glide on it turns the angle axes the short way round and the rest straight, and lands
  once every axis has. One whose axes all add runs on lanes as a sum with a turn per axis; one
  mixing ops (`sum` with `mul`) runs on lanes through its own fold. `vec(n, of)` is unchanged.
- A member of `vec(axes)` may span several axes: `vec([sum(), quat(), angle({ turn: 2 * Math.PI })])`
  is six numbers, the middle four a rotation that composes, weighs and lerps as `quat` does, never
  axis by axis, and its rest is its members' rests end to end. A spring, tween or glide on it turns
  the rotation on its sphere, staying unit length, while the other axes move as before; a glide
  with bounds is refused, as on a `quat`. It runs on lanes through its own fold, rests at either
  sign of its rotation, `role` folds the rotation whole, and `axes` weighs it at one weight across
  its four axes. A plain vec takes the same paths as before. The `VecOf` type gives such a vec's
  value.
- `replaces` and `mix.velocity` sum a rotation as angular velocity, on a `quat` channel or a vec's
  quaternion member: each voice's rate `q'` read at its own `q` becomes `ω = 2 conj(q) ⊗ q'`, the
  `ω`s add, and the replacing voice starts at `½ q ⊗ [ω, 0]` at its own start. `mix.velocity` gives
  the rate at the first voice's rotation. Rates read at different rotations used to be added as
  numbers.
- `scale(of, from, to)` reads a signal along the host's own range as 0..1, holding at either end,
  so a scroll offset or a distance in pixels can weight a voice without a hand-written wrapper.
  `from` above `to` runs it backward, and `{ curve }` takes any easing to bend the climb. It is an
  input wherever `of` is, which a plain wrapper function silently is not.
- A mix with no `history` can be `inert` with a signal on a weight: a `level`, an `input` that has
  reported a change, a `peak`, `share` or `scale` of those, or a landed `slew`, `lag` or `gate` over
  them. Setting the level or touching the input wakes the loop, and a follower eases on from where it
  stood, however long the loop slept. An `input` touched for some changes and not others now shows
  the rest only at the next wake.

### Changed

- On a mix the host has read as `inert` since its last sync, a fade (a role's included), a voice's
  rate, ramp or seek, and a motion's `to`, `push` or `set` with no time of its own count from the
  next sync, as a cue does. They counted from the last frame, so after a long sleep each was over by
  the next.

### Fixed

- `marks`, and `book` through it, no longer visit every voice on each call. A mix keeps its voices'
  marks sorted by mix time and works out again only the voices something touched, so asking what
  came due costs what lies in the window: at 10,000 idle timers, 1.2 ms a frame before, under a
  microsecond after. A mix whose own clock can run back still visits every voice.
- A `vec(n, angle())` runs on lanes, and the GPU folds it.
- A `vec(n, angle())` rests a whole number of turns from its rest on each axis, as an `angle()`
  does, so `atRest` and `fade({ at: 'rest' })` see it, and a `from: 'current'` retarget leaves at
  the speed each axis had the short way round rather than across the wrap.
- The gpu engine folds nothing at a sync that leaves an inert mix as it was, with no owner and no
  staggered motion in it: `channel()` gives the last fold's buffers again. `read()` still folds each
  frame it is asked.

## 1.7.0

### Added

- `remap` on a voice runs its clock through a window of its patch's time and a curve: each pass
  plays `window: [from, to]` (default the whole pass) along `curve` over `length` ms. With `loop`
  and `rate` it plays or loops a slice, plays one backward (`to` below `from`), freezes a frame (a
  window of one time) or scrubs (a curve that turns back). The patch is read at the remapped time,
  which `setting.elapsed` reports; `marks`, `hits`, `seek` and `setting.pass` count on the voice's
  own clock. Not for a motion. Such a voice runs off lanes (`'remap'`) and on the CPU.
- `remap` on an owner runs the clock its children read through a window and a curve that never
  turns back: their starts count on it, and seeks, read-aheads and marks follow it. Not on a span
  or an arc.
- `sourceAt(remap, elapsed, duration, loop)` reads the patch time a remapped voice plays at, for a
  host that keeps its own clock; `remapLength(remap, duration)` is a pass's length.
- `@msb235/blits/show`'s cue `ease` is now its voices' remap curve, so it eases `keys` and `wave`
  patches too, not only `patch()` ones.

- `landed` on a voice's handle reads whether every subject the voice's motion reaches has landed
  where it heads, with no `to`, `push` or `set` waiting. It fades nothing and takes no subject off
  its lane, and a spring landed on 1 in a `sum` channel reads true where `atRest` reads false.
- `settleBy: 'length'` on a spring or a glide holds the distance left and the speed each as one
  length over the axes, as a Euclidean rest threshold does; `'axis'`, the default, holds each axis
  on its own.
- `landsIn` on a voice's handle: the fewest ms of voice time after the latest frame before
  `landed` can turn true, so a host waiting on a landing reads nothing until then. Exact for a
  coast, a bound from its energy for a spring, a tween's time left; 0 where it may land at the next
  frame or cannot be told, Infinity where it never can.
- `settleOn: 'speed'` on a coast (a spring with no stiffness, or a glide with no bounds) lands it
  once its speed is within `settle`, where it stands then, rather than once it is also within
  `settle` of where friction would stop it. The curve heads for that point from release, so it
  stops with no jump; a coast with a long time constant lands seconds sooner. The GPU leaves such a
  coast to the CPU, and a channel whose values lie in a space refuses it.
- `edge` on a glide with `bounds`: `'stop'` stops a coast on the edge it reaches, and
  `{ reflect: r }` turns it back with `r` of its speed, off the far edge too, under the same
  friction. `'spring'`, the default, springs it back as before.

### Fixed

- A read ahead across a jump the tape holds plays the jump before any event in the mix time it
  passes over. A voice that steps, waiting on a start given in host time, started in the read where
  host time fell before the jump, and carried the state it stepped there.
- A motion patch's `read`, and a handle's, cost a tenth of the allocation it did: a subject playing
  its latest stretch is read from its run, and a handle no longer looks its voice up among every
  voice cued. At 10,000 springs each read once a frame, a frame took 2.20 ms where it took 3.59
  (teitou, `bench/springreads.sh`).
- A seek back sends again what a `stepMs` patch sent in play after the moment sought. Where the
  record replaced had stepped further, the record put back took its state and skipped those steps'
  sends.
- A handle `seek` with `state: 'keep'` that takes a voice frozen after its end past that end steps
  each subject's state to the moment of the seek. It was left where the subject's last probe had
  stepped it, so a read ahead across the seek disagreed with play.
- An anchor on a score follows a voice's end when a subject met later moves it, under a transport
  as without one. On a transport it kept the end the voice had when the anchor was first placed.
- With a history store, an announced mark keeps its mix time once the transport pages the rate
  changes before it. Read through the rates left in memory, it moved, and so did a voice anchored
  on it.

## 1.6.0

### Added

- `ramping` on a mix and a transport reads the ramp of the rate under way: `{ to, left }`, the rate
  it heads for and the host ms left of it from the last sync, or null.
- `horizon` on a mix and a transport is the earliest mix time a `seek` reaches from memory: a seek
  to it lands and one before it throws. A host scrubbing under a finite `history.ms` clamps to it.

### Fixed

- `inert` on a transport with no mix on it reads its own clock: rate 0, no ramp under way, and no
  rate, ramp or seek since the last sync. It was always true.
- After a seek back, a call still ahead on the tape plays at the mix time it was made at. A jump
  (a seek ahead under `seek: 'jump'`, or one the rate never reached) moved host time apart from mix
  time without the tape knowing: a call made past a jump played at about where the seek back
  landed, and a jump seek short of the calls ahead shifted every one by the jump.
- A seek back and playing on jumps where the host jumped: a jump at the end of the tape is taped.
- A seek on a transport with no history and no mix moves host time no further: it stepped it on
  2⁻¹⁰ ms, which swallowed a later sync's host time finer than that.
- While a mix runs by a drive, `time` reads the last sync's own timestamp as `now`, where a host
  time finer than an ulp could read a step behind it, and predicts nothing below where running
  back stops.
- A sync never takes host time back: one at the last sync's timestamp could land an ulp behind it,
  short of the held step a jump stood on, and read the clock from before the jump.
- A jump seek ahead that a jump the tape played again already landed jumps no further, and tapes
  no second jump.
- A sync at the last sync's timestamp, and `time` there, read host time exactly where it stands:
  taking the offset back could land an ulp past it as well as behind, and move the clock.
- A seek ahead under `seek: 'play'` at a rate so slow that host time would land beyond where it
  can count a held step (about 278 years on) jumps there, as one the rate never carries does: it
  moved host time so far that no later sync could move it on.
- A drive that ends while a ramp is under way on the mix's own clock leaves the rate it ended at:
  it kept the ramp where the ramp's rate then matched, so a ramp to 0 began under a later rate.
- A seek ahead that lands where the recorded run never went, with calls still ahead on the tape,
  plays on by mix time at the rate the host gave it until it has made them, as a rate write there
  does.

## 1.5.3

### Added

- `penner` is public: the bezier or `linear()` data each of Penner's named curves stands for, for a
  host writing a named easing out as data.

## 1.5.2

### Fixed

- A seek while the mix runs back (a rate below 0) keeps a ramp under way running from where the
  seek landed; it held the rate the ramp had reached.

## 1.5.1

### Added

- `passesOf`, `passAt` and `phaseAt` are public: the passes a voice's `loop` plays, and the pass
  and phase `elapsed` ms fall in. `passAt` and `phaseAt` take `edge`, which reads the start of a
  pass after the first as the end of the one before, at phase 1 exactly.
- `slewStep(value, target, ms, { riseMs, fallMs })` is the step `slew` takes, for a host limiting
  a value outside a mix.
- Penner's easing curves are named easings, `'easeInQuad'` through `'easeInOutBounce'` (`PennerName`).
  Each is data, so it runs on the GPU: a cubic Bézier within 0.003 of Penner's function where one
  fits (18 of 30), otherwise `linear()` points within 0.001. `scripts/penner/fit.mjs` makes them.
- `transport({ seek: 'jump' })` makes a seek ahead jump there, leaving the rate and any ramp as
  they stood, for a transport kept as a clock; by default (`'play'`) it plays the mixes there,
  running a ramp out on the way. Recorded calls on the way are made either way.
- A transport with no history and no mix on it seeks, either way, moving its clock alone and
  keeping its rate and any ramp, and runs back at a rate below 0; both threw for want of history.

### Fixed

- A voice whose `loop` is a fraction ends partway through its last pass: past its end, loop 2.5
  reads pass 2 at phase 0.5, where it read pass 1.5 at phase 1. A pass and its phase are worked
  out from one product, so they no longer round onto different passes (`50 / 0.1` against
  `50 % 0.1`).
- After a seek, the mix clock reads exactly the time sought: a seek back into a time a jump ahead
  passed over, or ahead to a time finer than host time holds, read the jump's target or its
  neighbor on the next sync.
- A sync at the same timestamp after a run back that started and ended while a `rebase` was
  pending counts no time; it jumped over the whole gap since the rebase.
- A sync to a timestamp earlier than the last counts no time, as after a `rebase`, and the mix
  reads on from it; it threw.
- A rate, ramp or seek on a transport with no mix on it wakes its `onWake` listeners; nothing
  heard of it.
- A seek back to a time finer than host time holds, under a clock at rest, lands at a finite host
  time; it landed at Infinity, and the next rate read NaN.
- A sync with no host time gone by since the last leaves the mix clock where it stood. After a
  `rebase`, a seek to a time finer than host time holds there (`1e-300`, say) read back as its
  neighbor on the next sync at the same timestamp.

## 1.5.0

### Added

- `@msb235/blits/show`: a `Show` is a list of cues as plain data that round-trips through JSON, and
  `play(mix, show, kinds)` cues it on a mix under one owner. A kind cue names a factory in `kinds`
  that makes its patch or voices from its `params`, and places it by `start` (a time or an anchor
  to another cue), `length` or `end`, with `fade`, `ease`, `freeze` and `muted`. An arc cue plays
  as `mix.arc`, from `enter`, `active` and `exit` pieces with `hold` and `blend`. The handle
  stops, seeks or fades the whole show, and `handle.cues` holds each cue's own handles.
- `{ linear: [...] }` is an easing: CSS's `linear()`, straight lines between points, each an output
  alone (spread evenly between its neighbors), `[output, at]`, or `[output, from, to]` held over two
  inputs, with inputs as fractions where CSS writes percentages. It runs on the GPU: `curveData`
  packs its head in the curve's usual slot and its points after it, and a `keys` patch's packer
  moves them past its tracks.
- `steps` takes `jump: 'none'` and `jump: 'both'`, as CSS's `steps()` does, on the CPU and the
  GPU.
- `spring` takes a stiffness of 0: with damping it coasts as a `glide` of `ms` `1000 · mass /
  damping`, and a target changes nothing; with no damping either it moves on at its velocity for
  good. Each runs on the GPU too.

### Fixed

- A rate or ramp set after a seek back plays the calls recorded ahead on at that rate, as a rate
  below 0 already did, and keeps that rate across later seeks; it was recorded as a host call,
  which branched the tape and dropped every call ahead, the same rate set again included.
- A `spring`, `tween` or `glide` moves the way the channel it writes goes between two values, where
  it moved each number in a straight line. On an `angle` (or a `vec` of angles) a spring or tween
  heads the short way round: from 350 to 10 it no longer passes 180, and from 0 to 360 it no longer
  turns at all. Its value stays continuous, so it may land a whole number of turns from the target
  given; a glide still turns as far as it is flung. On a `quat` it turns along the sphere, as
  `lerp`'s arc, and stays a unit quaternion; its velocity is the quaternion's rate of change. On an
  `affine` it moves the transform's parts, as `lerp` does, the rotation the short way round. A glide
  with bounds on a `quat` or `affine` is refused, as on `ink`.
- A seek ahead to a time the mix's rate never carries it to, paused or slowing to rest short of it,
  jumps there and keeps the rate and any ramp as they stand; it threw "the mix's rate never
  reaches". A seek ahead on a transport with no mix on it moves the transport's clock, which stayed
  where it was.
- A ramp of the mix's rate ends on its target: host time far from 0 could land a few ulps short of
  the ramp's end and leave the rate just under it.
- Mix time stops at `Number.MAX_VALUE`: a rate that carried it to Infinity crashed a mix with
  nothing due and left a transport reading NaN.
- `time(Infinity)` after a ramp to rate 0 reads where the clock came to rest, where it read NaN.
- A child cued backward into a span (`rate` below 0) is refused at cue, as a span cued backward
  is; it was laid out with a negative length, placed at its start and let go on the first frame,
  and the span read a length of 0. Its handle can still turn it once it plays.
- A write to a handle whose voice is done is ignored: `seek`, `rate`, `ramp`, `weight` and
  `release` still changed what the handle read and were recorded for replay, where `fade`, `rise`,
  `to`, `push` and `set` were already ignored.
- A transport's clock moves while no mix is on it, so a mix joining later cues from the joining
  frame; it read NaN, and a voice cued then started at mix time 0.
- A mix on a transport whose history keeps inputs records what its input signals read, so a read
  back gets the value play read; the mix read its options before the transport's history replaced
  them, and asked the signal again.
- A subject dropped twice since a seek back gets back the index it had before the first drop,
  where it took its later index and read another subject's place, or none.
- A seek to the frame being played stays there: after a seek back into frames that rate 0 held at
  one mix time, it played again the calls held at that time and landed on a later frame's state.
- An event a stateful patch sends while stepping a subject outside its voice's bound (outside an
  `around` ball) names that voice and subject, where it named whichever was weighed last.
- A read back (`project` to a past frame) carries a subject's rest, as a seek does, so a subject a
  `fade({ at: 'rest' })` had taken out reads as gone where it showed the voice again.
- A seek back to after a subject came to rest under `fade({ at: 'rest' })`, from a copy kept
  before, puts its record back at rest; the record put back lost the rest it was copied over, so
  it stepped in the seek's frame and sent there what play sent at the rise.
- A seek back to after a handle `seek` that rebuilt a stateful record, from a copy kept before it,
  holds back what the record's steps sent in play by the moment sought; the record put back was
  rebuilt again at its first read and sent all of it a second time.
- `mix.trace` of a `wave` with negative `cycles` finds its corners and jumps; a triangle, saw or
  square running backward traced as straight lines and still read `exact`.
- A read ahead gives a staggered subject the delay a seek back left standing, where it asked
  `stagger` again and could read a different one.
- On the GPU, a channel whose name is no WGSL identifier (`'bg-tint'`) stays on the CPU; it made
  every kernel fail to compile, so nothing folded on the GPU.
- On the GPU, a fold over more than 4,194,240 subjects runs, in rows of workgroups; it went past
  the 65,535 workgroups a dispatch takes in one dimension and every subject read 0.

- With a history store, a seek back past memory plays again the calls made before the mix's rate
  ramped up from 0: once memory paged out the clocks before that ramp, each sync let the tape go
  of every call made before the ramp began, so a voice cued then never came back.
- A read ahead past a call the tape holds that refits a span fits it as play did: the read's
  copies numbered their frames from 0, so a child cued in the mix's first frame read as cued in
  the frame the call played in, was laid out again from there, and a staggered child read off.
- After a seek back, a record put back sends what its `stepMs` steps send past where play had sent
  from by the moment sought, whatever they stamp: a voice run back past a subject's start and
  turned forward, or a ramp or start moved since, steps later with stamps before the moment, which
  play sent and the seek's replay held back for good.
- With a history store, that holds past memory too: a seek back past memory holds back a put-back
  record's sends by the steps play had sent from by the moment sought, where it fell back to their
  stamps and lost what play first sent after the moment, stamped before it. The store is given
  each record's step count by frame as stream `sent`.
- With a history store, a seek back past memory to before a motion `set`, `to` or `push` shows the
  stretch the subject was playing then, where it showed the change's: the store kept one of the
  stretches two changes in one frame left, and dropped one released at the very time the next
  was, as under a voice clock at rate 0.
- A motion `set`, `to` or `push` shows while the mix's rate 0 holds its clock, from the next frame
  on, as a seek to that frame shows it, and in its own frame where nothing was read before it: a
  probe kept the value read at that time until the clock moved again.
- A seek back, or a read back, puts a rest-less channel's band state back as it stood at the
  moment sought, in a role and outside one: under a band of the host's own, a weight between
  `off` and `on` showed whatever the channel had switched to since, and a role decided as if met
  afresh. A read ahead in a role starts from the role's band state, where it started from none.
  A history store is handed the band state as the `band` stream.
- A retarget or push made before any frame read its subject lands, after a seek back to before
  that first read, where play landed it, in the tape's replay and in a read ahead: both stamped it
  at the frame it was made in. One made after such a seek waits for the subject's next read, as
  one made before any read does, where the record the seek kept made it land at once.
- A call the tape plays again after a seek back, in a frame where rate 0 held the mix clock,
  lands what the host's sync there landed: a span child played in its cue frame stayed on in that
  frame, where play had already let it go.
- A read ahead (`project`) on a transport past the drop of a mix the tape holds reads that mix as it
  stood at the drop, as play shows it, where a mix with a spring or another stepped voice on it went
  on moving past the drop.
- A read ahead takes a subject out of a voice faded `at: 'rest'` only where the time read finds it
  resting, as play does at a frame: one resting at a known event on the way, such as the voice's
  own start, which no frame landed on, read as gone though play still showed it.
- A read ahead takes a subject out of a voice faded `at: 'rest'` at a call the tape holds where the
  call came before anything read its mix that frame, as that frame's read did: a voice cued and
  faded at rest in one frame, resting at its start, read as still playing past it.
- A seek back and play on through a `rebase` whose sync holds a host call moves every mix waiting
  on something to land, as play did: a mix cued into in the frame before still showed that
  frame, such as a child its span's fit skipped holding its last frame a frame too long.
- A staggered subject waiting on an owner whose clock stands still starts where that clock reaches
  its delay once it moves again, however many times the rate was written meanwhile: a second
  `rate = 0` while stopped let it start from a stand-in time instead, earlier than the owner's
  clock put it, and a seek back replayed it later than play had.
- With a history store, a voice anchored on an announced mark that memory has already paged out
  finds it, as it would with every mark in memory: it waited pending for good. Memory keeps, of the
  marks it pages, the first, last, earliest and latest a query could pick.
- A mix seek back to the frame of an owner's handle `seek` plays the part that seek took it to, as
  that frame did: an arc sought into its `active` part showed the part's first frame instead.
- A `set`, `to` or `push` on a motion voice waits for its time again after a handle `seek` back
  past it under history, once it is older than `history.ms`: it played early from then on, and a
  read back disagreed with play.
- A staggered subject whose voice's clock will never reach it, by its controls then (at rate 0, or
  running back after a handle `seek` sent it before its start), waits for the clock that does: it
  fades in, and a stepping patch steps afresh, from where a later `seek`, `rate` or `ramp` brings
  the clock to it. A placeholder start was taken instead, and a later write that moved the clock did
  not move it, so play disagreed with a seek or read back to the same frame.
- A stepping patch frozen before its start, run back past it and then turned by a `rate` or
  `ramp` write before the next frame, steps to where it reached its start, as it does with no
  write; it stopped where the frame before had left it, and a seek back to that frame disagreed.
- A handle's `rate` or `ramp` write after a staggered subject of a stepping patch had started
  steps it on from where it was, where it stepped it again over the time it had already stepped.
- A `set`, `to` or `push` on a motion voice whose clock stood still, at rate 0, stays out of the
  frames before it under history: a seek back to before it played it a frame early, and a read back
  to one of those frames showed it.
- A subject dropped while a read ahead or read back plays to it has no plot position from then on in
  that read, as in play: `around` and `within` voices cued after the drop read it at the position it
  had.
- A read ahead past a subject faded out of a motion voice and brought back by a retarget or push
  meets it afresh, as play does, where it read the subject as unreached from the stop it was faded
  out at, and the voice contributed nothing.
- A read ahead (`project`) past a call the tape holds reads an `around` or `within` voice by its
  plot, where it read 0 for every subject once the call was behind it.
- A read ahead to the moment of an instant `fade({ subject, over: 0 })` reads nothing of that
  subject on a voice cued on the way, as play does, where it still read the subject from the stop
  before the fade.
- A span's `out` and `end` marks are where its fit ends, with no `fade.out` of its own added, as
  it leaves in play: a read ahead started a voice anchored `{ after }` a span with `fade.out` that
  much later than play did, and `marks` listed the span's `end` that much late.
- A child cued into a span mid-frame plays in that frame from where the span's fit puts it, as a
  voice cued at its start does, and one the fit skips shows its last frame there. It waited for the
  next frame, so its cue frame showed nothing where a seek or read back to that frame showed it
  playing. One a later cue in the same frame ranks behind waits again.
- A handle `seek` that takes an owner, such as an arc, past a waiting child's start starts that child
  in the same frame, as a voice cued at its start does. It waited for the next frame that moved the
  clock, so the frame of the seek showed the child's first frame where a read back of it showed
  where the seek put it, and with the mix's `rate` at 0 it waited for good.
- With a history store, a motion patch whose voice has ended still pages a dropped subject's run and
  its older stretches as they leave memory. It let them go unpaged, so a seek or read back past
  memory lost a `set` made on a subject later dropped once any other subject was dropped after the
  voice ended, and played the subject from its first stretch.
- Under history, a seek or read back to before a `drop` gives the subject its `plot` or `place`
  index again, so `around` and `within` voices read it as they did then. The drop freed the index
  for good, and they read 0 for it until a new `plot`. The index is handed out again once history
  no longer reaches the drop.
- A mix dropped from its transport reads as it stood at the drop: its clock stays at the
  transport's mix time then. It read at the transport's clock, so a stepping voice kept playing on
  whenever it was probed, and a seek to a frame after the drop showed a state no frame had shown.
- Calls made in the frame after a `rebase` play again in that frame after a seek back, not in the
  frame before it. The two frames shared one host time, so the tape could not tell them apart and
  a seek forward or back to the earlier frame showed the later one's cues. Under a tape a rebase
  now holds the mix clock for 2⁻¹⁰ host ms, as rate 0 would, giving that frame a host time of its
  own.
- A seek back holds back only the events a subject sends again while it steps back up to the
  moment sought. It held back every event stamped at or before that moment, so one first sent
  after it was lost on the way forward again: a voice cued later with `seek` or a `start` in the
  past, or rebuilt by a handle's `seek`, sent nothing for its steps before the moment.
- Fading or muting a child its owner keeps quiet past its passes under history leaves it quiet. It
  started a fade from full weight, so its last frame came back for the length of the fade, where
  without history the child had left and read 0.
- A motion voice whose subjects were all dropped while they waited out their stagger goes `inert`
  once past it. It kept their records listed as waiting, unread for good, so `inert` never held:
  100 subjects probed and dropped inside a 500 ms stagger left a spring awake to the end.
- A transport running back (a rate below 0) wakes its `onWake` listeners after each sync, as one
  playing forward does: after the first wake they went silent until the run back ended, so a host
  that slept on `inert` while held at the start never woke for a cue or a rate change.
- A `from: 'current'` voice on a channel whose own `lerp`, or a patch's `lerpBy`, goes the short
  way round bends its first segment along that lerp's travel, as it does on `angle()` and `quat()`,
  where it bent against the stops as written and swung the wrong way round first.
- A looping `from: 'current'` voice leaves at the subject's speed on its first pass only. Every
  later pass started at that speed again, jumping back toward where the subject had been.
- A `from: 'current'` voice leaves at the subject's speed whatever its `rate`, where it left at that
  speed times its rate, and a channel its `delayBy` holds leaves at it once the delay is out, where
  it left at the speed scaled by the duration over what the delay left of it.
- A patch that probes another subject while lanes fill a voice weighed by `around` reads that
  subject's `around` weights at its own place. It read them at the place of the subject being
  filled, so on lanes a probe of a voice's leader could read 0 where the general path read 1.
- A transport's `project` read back to before a `drop` reads the dropped mix, as a seek there puts
  it back. It threw that the mix is not on the transport.
- A ticker's `stop` called during a frame, from a mix's sync or an `after` callback, stops the
  loop. It was ignored, the frame asking for the next as it ended.
- A debugger's `watch` callback that throws no longer makes the host's `sync` throw and skip the
  frame, nor stops the other watchers: its error is thrown again on a microtask.
- A `call` whose `fn` throws is taped all the same, so what it did before it threw is made again
  after a seek, where it was lost at the next one. Made again by a seek or a sync, an `fn` that
  throws no longer fails it: its error is thrown again on a microtask.
- An `onSeek` listener that seeks again ends the telling of the seek it heard, so the listeners
  after it hear only the seek the mix stands at; so does an `onWake` listener the seek woke that
  seeks again, where every `onSeek` listener heard the seek it had left. A listener that only syncs
  leaves the seek told to every listener. They heard the outer seek last, so a driver
  following them took back to a time the mix had left. A listener that throws no longer stops the
  rest, nor other mixes' on the transport: its error is thrown again on a microtask.
- A patch's `step` that throws partway through the ticks a `stepMs` frame owes no longer runs the
  ticks before it again on the next read, where a frame owing 10 stepped 14 times; the setting's
  `timestamp` and `dt` go back to the frame's, where they kept the last tick's.
- A booker's `take` that throws no longer books the items after it twice, nor stops the sync: its
  error is thrown again on a microtask and the rest are taken. A `take` that cancels its booker
  stops the takes after it, where they went on into bookings the cancel had just cleared.
- An `onWake` listener that throws no longer leaves a cue, a rate or a seek half made. The cue
  played but was never taped, so the next seek back threw, and the rate was not taped, so a replay
  played at the old one; later listeners, a ticker's among them, never heard, and the mix never woke
  again. Its error is thrown again on a microtask, and listeners now hear of a cue, a rate or a
  seek once it is whole, a seek's with every mix on the transport put back, and of a `call` once it
  is taped. Woken inside the call, what a listener did was taken as the call's own and never taped,
  so a seek back lost it.
- A motion voice lets go of a subject dropped or faded out of it while it waited out its stagger.
  It kept every such subject, holding the object from being collected, and walked them all each
  time `inert` asked after the voice. Under history, what it keeps for a seek back goes once memory
  no longer reaches it; a history store pages it as stream `met`, so a seek past memory still puts
  back a subject met and unread then. With a store it kept them all: 3,997 after 4,000 frames of one met and one dropped each.
- Under a history store, a sync asks once whether each voice gone past memory can page out, and
  passes over those that cannot from then on. It asked after every one at every sync, so idle frames
  slowed with each voice cued without `as` that had left: 2,000 syncs over 10,000 such voices took
  293 ms, against 4 ms now.
- Under a history store, a staggered voice keeps the `stagger` answers it gave for `history.ms`, as
  without one, where it kept every one for good: 9,999 after 5,000 frames of a subject met and one
  dropped each frame. A seek past memory asks `stagger` again for a subject the replay meets
  afresh, so a stagger that answers one subject differently from call to call replays differently
  there.
- Under a history store, a voice lets go of a subject's key when the subject is dropped or faded
  out of it, and takes it back where a seek back brings the subject back. It kept one per subject
  it ever met, and walked them all each time it paged out.
- `blend` checks every member before it cues any, so a member the mix refuses, by its kit, its
  `hits`, its engine or a span owner that cannot fit it, leaves none behind. The members before it
  stayed cued, and one alone played at full weight. An `onWake` listener hears of a blend once
  it is whole, where it woke after the first member, which it read playing alone.
- `fade({ at })` at or behind now, on a voice yet to start, fades from `at` as `fade()` does from
  now. It began the fade at the voice's start instead, so `fade({ at: now, over: 50 })` of a voice
  starting 100 ms later played it at partial weight, where `fade({ over: 50 })` showed nothing.
- A voice faded before its start and raised after it begins as one never faded does. It went live
  without beginning, so where its owner was sought back before its start, a seek of the mix back
  read it as still to start, though it had played.
- A voice faded and raised over and over keeps only the stalls its fade in still climbs through,
  and none with no fade in. It kept two numbers per rise for good, copied the list at each, and
  walked all of them at every weight read: with a 100 ms fade in, a thousand frames of alternating
  fades over 200 subjects went from 144 ms to 3,162 ms after 20,000 frames.
- `trace` refuses a window and `grid` giving more than a million points with a `RangeError`, where
  it tried to read them all and ran out of memory.
- Under a debugger's hold, a host `seek` to a time history cannot reach, or a `ramp` over a time
  that is not one, throws when it is made, as it does unheld. It was taken, and threw from the
  hold's `free()`, losing every call made after it. A call that still throws as the hold is freed
  no longer stops the rest. A held seek takes a time `prepare` paged back in, as an unheld one
  does, and refuses a frame that is not a whole number when it is made. `Hold.step` refuses a
  negative or non-finite step, where it did nothing.
- A span child with no time left, free to play slower without end, keeps its rate while the others
  slow to fill the budget, where it was set to rate 0 and laid out at NaN.
- `bind(...).drop()`, and quarks' and tone's `drop` through it, cuts every voice cued on the
  subject: one already fading slowly or waiting for rest played on, keeping the mix from going inert
  for good, and one a seek back had brought back after it ended was missed.
- A span child given `faster: Infinity`, in a span too short for it, plays no faster than still
  shortens the span, to within 1 ms. Where its children could not fit it was set to rate Infinity
  and played in no time, and where they fit only as the rate grew without end, as in a span with
  no budget, at a rate near 3e11.
- A span's `played` settles where its fit ends, its `coast`, or as it leaves where a fade cuts it
  sooner, true where every voice it held played. It settled once the voices held so far had
  played, so a span with budget left reported true at its first child's end, while its `coast`
  read its budget's, and then took a late child that could still be cut short.
- A channel bounded at an infinity, `sum({ bounds: [0, Infinity] })`, folds on the GPU, clamped to
  the largest f32 there; its kernel failed to compile, so `channel()` and `read()` gave null for
  every channel of the mix. One bounded past the largest f32 stays on the CPU, and `reasons()` says
  why.
- A voice cued inside `Mix.call` keeps its place ahead of voices the host cued after the call when
  the mix plays past it again after a seek back. Made again, it sorted after them, so on a `last()`
  channel the earlier voice won. A host's call on the handle it gave, a `fade` say, acts on the
  voice made again, where it acted on the one the seek let go and was lost.
- A seek ahead refused because the mix's rate never reaches the time sought leaves the mix where
  it stood. It had already played the recorded calls on the way, leaving the mix at the moment
  rate 0 held it, at that rate, with its clock running back on the next sync.
- A subject that left a voice with a stateful patch between two seeks back, with no read of it
  between them, is put back as it stood at the second seek's moment; it was met afresh instead,
  its state starting over.
- A voice cued `from: 'current'` on an `angle()` or a `quat()` takes over a subject turning across
  180° at the speed it was turning, as it does anywhere else; it read the wrap as a spin of
  thousands of degrees a second, and a stop written in the next turn as most of a turn to go, and
  swung wildly off the short way.
- An `angle()` a whole number of turns from its rest, 360 for one resting at 0, is at rest, and a
  `quat()` at minus the identity is too: `atRest` said no, and a `fade({ at: 'rest' })` on a voice
  ending there stayed `fading` for good.
- A voice cued `from: 'current'` under an easing that dives below 0 as it starts, a bezier like
  `[0, -0.5, 0.5, 1]` or a function, runs as written; it bent the first segment to match the
  subject's speed as though the curve left at a finite slope, overshooting the dip.
- A `track()` of arrays reads a zero on every axis once cleared, `[0, 0]` for a pointer's x and y;
  it read `[0]`.
- A `pull` after a `drop` reads a dropped subject that joins the list again as itself; with lanes
  on, it could read the values of the subject the pull renumbered into the dropped one's number.
- With lanes on, a motion voice (tween, spring, glide) no longer starts for a subject that was
  only probed at weight 0, as at a fade's first frame, on a later frame that probes other
  subjects; it called `from`, made a `read`, and kept `inert` false where lanes off did none.
- With lanes on, a motion voice weighted by a signal keeps the value a probe already read at this
  time when the motion is `set`, `push`ed or sent `to` before the next probe, in the same frame or
  after a sync again at the same time, as lanes off does; the change showed at once.
- `inert` reads false after a handle's `seek` takes a motion voice (tween, spring, glide) that had
  landed back into its stretch; it stayed true while the motion moved again.
- With lanes on, an `around` ball moved between two probes of one frame changes the weights the
  next probe reads, as it does with lanes off; the lanes kept the weights of their last fill. This
  holds for a ball read through `peak`, `share`, `slew`, `lag`, `gate`, `input(read, of)` or a
  blend's signal too, where only a bare `around` weight was watched.
- A hold's `step(ms)` plays a mix running back (a rate below 0) `ms` further on, as it does any
  other mix; it stepped the mix back instead, and the debug panel's step button with it.
- A motion patch (tween, spring, glide) on `ink()` under a blend mode, `ink(multiply())` and the
  rest, travels round the hue as `ink`'s own blending does; it cut straight across OKLab.
- A voice or owner cued with `start: NaN` is refused with a `RangeError`, where it waited for good
  without a word.
- A voice anchored on its own name follows the last other voice of that name, as one anchored on
  its own tag does, where it was refused as waiting on itself, even one that has left and been
  forgotten. It is still refused when no voice has carried the name.
- A numeric placement anchor of `NaN` (`anchor: { in: NaN }` and the rest), or an anchor offset
  `by` that is not finite, inside `all` and `any` too, is refused with a `RangeError`, where the
  voice waited for good without a word.
- A mix dropped from its transport refuses `mute()`, `drop(subject)` and writes through its voices'
  handles, `to`, `push` and `set` among them, as it refused `cue` and `touch`: a mute retired every voice of a mix the transport no
  longer synced.
- A mix paused at rate 0 under `history` lets go of the frames it holds once they are older than
  `history.ms` of host time, store or not; it kept every one for as long as it stayed paused, 10,002
  records after 10,000 syncs where it now holds 81. `seek({ frame })` reaches a held frame for that
  long. This held too when the frame list closed up just as the pause began, where
  about one pause in 512 kept 512 more frames than it should for as long as it lasted.
- A fading child whose owner runs or is sought back before the child's start shows as waiting on
  the lanes too, as it does off them: the lanes went on reading the child's own clock.
- A voice that ended before a recorded call shows again in the frames before its end after a seek
  back: one sync jumping past that call while the tape played it again left the voice in the
  frame before.
- A child cued under an owner standing still at rate 0 fades in from its cue, where it counted its
  fade from the moment the owner stopped.
- A voice cued while the mix is rebased shows on the sync the mix resumes on, where it waited a
  frame.
- A mix running back and held at the earliest moment history reaches begins a new frame after a
  call the host makes there, where the frames after it kept the number of the one before, so a seek
  to one showed another.
- The functions made for a kit's channels are kept for at most 256 kits, so a host that keeps
  making mixes with new kits no longer holds every one it ever made.
- A seek back and on, on the lanes, no longer reads 0 for one frame from a voice weighed by a ball
  (`around` or `within`): the lanes the seek rebuilt counted their fills from 0 again, and met fill
  stamps the voice's bound kept from before.
- `to`, `push` and `set` on the handle of a voice that is done do nothing. They reached its motion
  patch unrecorded, and a seek back that brought the voice back applied them at its next read.
- A subject whose number moved (`pull` on a list kept dense) is released when it is collected,
  where a registry rebuilt during the move could leave its new number held for good.
- The first frame that reads many new object subjects costs less: the lanes number each subject
  without an unregister token, which cost about 0.17 µs a subject. The frame after one voice over
  1M subjects is cued takes 1.15 s from 1.35 (node, teitou). A voice naming a long list no longer
  stores, per subject, how many such lists it has checked the subject against, which takes about
  10% more off that frame: 148 ms from 164 at 200k subjects (node, teitou, 12 rounds).
- A voice naming the same long list of subjects as another voice of its mix cued recently shares
  that voice's list instead of building its own: cueing three voices over 1M subjects, as a
  scene with a move, a bob and a staggered nudge does, takes about 6 ms for each after the first,
  where each took about 125 (node, orochi).
- `pull` and `probe` on lanes no longer read every subject through the general path while a voice
  naming no subjects plays off lanes bounded by `within` or an `around` ball, only the subjects
  within it and those it left still weighted: a stateful voice around a small ball over 10,000
  one-subject tweens reads 0.34 ms a frame, where it read 1.80, against 0.30 with no such voice
  (studio, shared).
- `atRest` reads a subject from the lanes while a voice off lanes that does not reach it plays,
  where it folded every subject: asking it of 10,000 tweens beside one such voice takes 0.60 ms,
  where it took 1.02 (studio, shared).
- Stopping a voice and dropping its subject among 40,000 one-subject crowd voices read by `pull`
  costs about 9% less, 2.77 µs from 3.04 (msb-uai, 16 rounds), since a stop no longer looks the
  voice's crowd row up in a map by its id.
- Motion patches retargeted every frame no longer read slower through `pull` on lanes than off,
  without `history`: a pull's fill commits the changes due for the subjects it reads, where it used
  to hand each to the general path. 5,000 springs, about 2,900 of them retargeted a frame, under
  three `ink` holds read 2.11 ms from 2.64, against 2.58 off lanes, and the stress demo's heatmap
  reads 2.35 ms on lanes against 2.36 off, where it read 3.71 against 3.09 (msb-uai).
- `pull` over a crowd on lanes no longer reads every subject through the general path while a voice
  naming its subjects plays off lanes, only the subjects it names: with one such voice among 10,000
  one-subject tweens, a frame takes 0.35 ms against 0.33 with none, where it took 0.63 (studio,
  shared).
- Reading motion patches retargeted every frame takes about a third less time without `history`,
  since committing a change no longer builds the stretch it replaces only to let it go: 5,000
  springs, about 2,900 of them retargeted a frame, read through `pull` in 0.86 ms from 1.39, and
  1.07 from 1.66 on lanes (teitou).
- A steady frame of 10,000 one-subject tweens read by `pull` costs about 15% less (0.228 ms from
  0.270, 0.179 from 0.207 once landed), and one tween over 10,000 subjects with a fade in about 20%
  less once every subject's fade in is over (0.237 from 0.294) (msb-uai).
- A crowd of one-subject voices read a part at a time keeps filling down to where filling stops
  paying for its kind, rather than handing every subject to the general path below 60% read:
  `pull` over every other one of 10,000 tweens takes 0.41 ms a frame from 1.58, and over a fifth of
  10,000 keys voices 0.21 from 1.11 (studio, shared).
- A steady frame of 10,000 one-subject tweens read by `pull` costs about 15% less (0.225 ms from
  0.271, 0.175 from 0.203 once landed), and one tween over 10,000 subjects with a fade in about 20%
  less once every subject's fade in is over (0.236 from 0.297) (msb-uai).
- Keys voices on lanes fold each channel's numbers with its arithmetic asked once a channel, not once
  a number: 10,000 subjects under three keys voices read by `pull` take 0.46 ms a frame from 0.56,
  10,000 one-subject keys voices that hold at their ends 0.23 from 0.27, and 10,000 springs 0.43
  from 0.46 (teitou).
- A host probing into its own object under `retargets: true` pays about 60% less for it: a
  10,000-subject probe frame of `tweens` costs 0.745 ms against 0.608 without the option, where it
  cost 0.951, and of `keys` 1.172 against 1.033, where it cost 1.372 (teitou).
- A voice ending that ran off lanes, on channels no other voice writes, no longer has the mix
  recheck every voice for lanes: a frame where one ends among 10,000 one-subject tweens read by
  `pull` takes 0.5 ms, from 3.7 (teitou).
- `pull` over a list kept in order by removing a subject and appending the next, as `filter` then
  `push` does, no longer renumbers every subject after the gap: 0.6 ms a frame at 10,000 subjects,
  from 9.7 (teitou).
- An `ink()` color on lanes folds as a sum rather than through a call per voice and subject: 10,000
  subjects under two keys voices read 1.50 ms a frame from 1.64, and 0.65 from 0.88 through `pull`
  (msb-uai, shared).
- Cueing a staggered voice over many subjects takes about half as long: at 1M subjects, 35 ms on the
  stock mixer from 71, and 41 on the gpu engine from 76 (teitou). A stagger answering `undefined`
  now delays its subject by 0 everywhere; the general path used to ask it again.
- A patch whose first call is made on lanes, or by a GPU mix folding a shader patch on the CPU, warns,
  outside production, of a key it returns that is not in its `writes`, as one first called on the
  general path does; the mix drops that key either way.
- The error for a `within` voice with no signal weight names the hard-edged disk it suggests as
  `mix.around(ball, { ease: { steps: 1, jump: 'start' } })`; the call it gave before, with `steps` and
  `jump` outside `ease`, made a linear falloff.
- A sync under `history` no longer throws `RangeError: Maximum call stack size exceeded` when it
  lets go of old voices while keeping hundreds of thousands of others finished out of order.
- An easing of `{ steps }` refuses a count that is not a whole number of 1 or more, and one of
  `{ bezier }` an x outside 0 to 1 or a y that is not finite, with a `RangeError`, as CSS does. A
  count of 0 gave NaN, a fraction stopped short of 1, and an x outside 0 to 1 was solved at an
  arbitrary point.
- A voice cued `within` a bound weighs a subject outside it at 0 when `atRest` reads it after a
  probe, as the probe did, instead of reading its signal there.
- A channel whose values are typed arrays is found at its rest, so a fade `at: 'rest'` on it ends
  instead of fading forever, and its `bounds` clamp it as they clamp a plain array.
- A fade, `rise`, `mute`, and a cue's `fade: { in, out }` refuse a time that is not finite and 0 or
  more, as a rate ramp does, with a `RangeError`. A NaN `over` used to leave the voice fading forever
  at a NaN weight, and a negative one cut it off at full weight.
- `fling` lets go at rest when the pointer sat still for longer than `stop` before the release: the
  release itself no longer counts as a fresh sample when the pointer did not move to it.
- A voice whose rate is written more than 256 times keeps its latest 256 past clocks, as a child's
  handle does, so a subject whose stagger delay runs out late takes its origin from the clock it
  ran on. It kept the first 256 and placed every later origin by its current rate.
- Under `history` with `inputs`, an input read again while rate 0 holds mix time still is recorded,
  and paged to a store, under the frame that read it, not the earlier frame whose value it replaced.
- Under reduced motion, an arc's `in` mark no longer waits on its fade in, and an arc set to leave
  before its hold ends lists its `end` where it leaves, not a fade out later.
- Under reduced motion, an `in` or `end` anchor places the voice on the anchored time itself:
  it no longer starts the voice early, or ends it early, by a fade that is not played.
- Under reduced motion, a voice's `in` mark is its start, as the fade in it would wait for is not
  played; it was listed after the fade's length, even after the voice had ended.
- On a transport without `history`, a mark announced as now starts the voices anchored on it in
  every mix on the transport, not only in the first: the first mix no longer lets go of it before
  the others place.
- A record a seek reuses no longer keeps the trail row it held before, so a trail no longer
  reads or writes its poses in a row another subject owns.
- A `last` channel holding a `DataView` no longer throws as keys are built or a rest is copied:
  it is copied as a `DataView` over its own bytes.
- `affine` keeps a transform with no extent along x: it takes its rotation from its y axis, so
  `lerp` between it and itself, and `matrix(partsOf(m))`, give it back where they collapsed it to
  a point.
- `affine` blends shear as an amount along the x axis, not as CSS's angle, so a transform whose y
  axis lies along its x axis keeps it under a weight or a lerp instead of losing it. Between
  transforms whose shear and y scale both change, the frames in between now differ from CSS's.
- A subject plotted or put at an infinity no longer hides every other subject from `within` and
  `around`: like one at NaN, it is in no cell.
- `fling` places the subject at the release point and counts it in the launch velocity, and lets
  go at rest when it loses the pointer capture, where the drag stayed stuck and refused the next
  press.
- A read ahead past a subject whose `fade({ subject, over })` ramp had run out, brought back by a
  `set`, `to` or `push`, meets it afresh, as play does: a read's copies never take a subject out
  where its ramp ends, so the change found it still on its way out and it showed nothing.
- A child an owner keeps quiet past its passes, brought back into them by a handle `seek`, climbs
  back from where the fade it went quiet with ends, or from the seek where that came later, at any
  frame rate: it climbed from the first frame after both. A read ahead past its cue keeps it quiet
  with its owner, as play does under history, where it let the child leave and showed nothing.
- A seek to the frame a span child was cued in, at its start, while the span's clock ran back,
  finds it waiting, as play does: it put back a child the fit had skipped as already at its end,
  showing its last frame under `freeze: 'after'`.

## 1.4.0

### Added

- Positions on 1, 2 or 3 axes: `plot(subjects, xy, { axes, cell })` takes `axes` numbers a subject,
  2 by default, and `put(subject, x, y?, z?)` as many, an axis left out as 0. `within` and
  `around` take a `Ball`, `{ x, y?, z?, r }`, read by field over the axes `plot` gave, so
  `{ x, r }` is a span on a line; `Circle` stays as the ball on 2 axes. Deprecated: `cell` as
  `plot`'s third argument, `plot(subjects, xy, cell)`, which is still taken for this release with a
  warning once a mix outside production.
- `mix.describe()` says whether each voice runs on a lane: its `lane` is `{ on: true }`, or
  `{ on: false, why }`, where `why` names the rule that kept it off, such as `'state'` for a patch
  keeping state, `'input'` for an input signal no `input()` made, or `'shared'` for a channel a voice
  off lanes also writes (`OffLane` lists them). It reads what the lanes decided at the last probe or
  `pull`, so a voice cued since reads `'new'`.

### Fixed

- A frame where staggered voices naming many subjects start or end costs far less on the gpu
  engine: at 1M subjects, 0.13–0.19 ms of sync and fold where a scene starts, from 2.8–3.2 (0.6–0.7
  for the first, from 3.6–4.0), and 0.10–0.17 where its staggered voice ends, from 0.53–0.67
  (teitou). A voice's distinct delays are
  worked out as it is cued, and its codes past 64 KB sent once into a buffer of their own and
  copied on the GPU wherever they are laid.
- A mix whose voices name more than 8 different lists of over 4,096 subjects no longer stalls a
  sync while the named index grows: such a list is filed under a subject only once the mix asks
  for that subject's voices, which the gpu engine never does. At 1M subjects in 16 slices, the
  worst sync on teitou fell from 5–6.5 ms to 0.01 ms.
- A hold's `free` no longer throws for a host's seek to a frame the hold's own `seek` let go
  meanwhile: it seeks that frame's mix time instead. A host seek naming a frame history does not
  hold is refused when the host makes it, not at `free`.
- A sync after a `rebase` plays on from exactly where the mix stood. Worked out through the host
  offset, it could land an ulp early, before the mix's first frame, where a seek to the mix's own
  `now` then threw.
- A staggered voice reaching its subjects by `target` ends where the live mix ended it after a seek
  back, in a replay or a read ahead that reads none of its later-staggered subjects. A seek back
  before its cue forgot the staggers it had met, so one reading only its earlier subjects ended it
  early.
- The `gpu` engine hands a weight signal it reads per subject the `dt` a probe would: each
  subject's own, counting from its last read even across a frame the voice was not read in, a
  `touch`, a voice's `seek`, or the subjects registered again, and set back by a mix's seek back as
  a probe's is. It had counted one `dt` per voice and started over after any of those. Reading a
  voice with no delays is faster for it: 10.4 ms a frame against 14.6 at 1,000,000 subjects.
- A tween, spring or glide voice on a lane hands its weight signal the gap since the subject's
  last read, as off lanes. It had handed the gap since the subject was first read.
- A read ahead past many known events of a stateful mix keeps one record store for a voice's copies
  at all its stops, not one a stop, so a subject goes on from stop to stop with one lookup: 13–22%
  faster on the bench's `far` and `redo` rows, 311 against 245 ms a frame at 10,000 subjects.
- A read ahead no longer asks a voice's `stagger` again for a subject dropped on the way: it takes
  the answer the live mix got, so a `stagger` that answers differently on a second ask places the
  subject where the live mix did.
- A subject's first `dt` counts from its `since`, where its delay runs out or its voice starts, on
  both engines, as a stateful patch's first step already did. It had counted from when the subject
  was first probed: probed every frame from 10 ms, a subject whose delay runs out at 40 first showed
  at 42 with `dt` 32, now 2. The `gpu` engine also counted a voice cued with a `start` ahead from
  the first frame it read the voice. A subject shown frozen before its `since` still starts at
  `dt` 0.
- A replay after a seek back no longer asks a voice's `stagger` again for a subject the live mix
  asked, whether the replay meets it afresh or after a `drop` it plays again: under history each
  voice keeps its answers, in the order given, for as long as history reaches the moment each was
  given. A subject brought back by a motion patch is asked once, where it was asked twice.
- A stateful voice with `catchUp: 'fresh'` replays where the live mix stepped after a seek back into
  a subject's wait out its `stagger` or `start`. History kept no copy of a record until it first
  stepped, so the replay met the subject again past its start and skipped to the step grid, one
  step behind the live run; a waiting record is now copied when first probed.
- The `gpu` engine does the same. After a seek back its table of `stagger` answers held the latest
  ones, and a `drop` it played again had it ask `stagger` once more, so a `stagger` answering
  differently on a second ask placed the subject elsewhere than the live mix had. It now takes its
  answers from the voice's kept ones, as the CPU does.
- Starting 10,000 one-subject tween, spring or glide voices at once takes a 27.6 ms first frame
  where it took 29.2: a motion the mix plays on its lanes keeps its stretch there, with no buffer
  of its own.

## 1.3.0

### Added

- `Mix.describe()` returns an `Outline`: the kit's channels with their `kind`, and each voice
  `voices()` lists, owners, spans and arcs among them, with its handle's `id`, the owner it plays
  under, an arc part, what it writes, its role, what sets its weight, whether a `stagger` or
  `target` acts per subject, and its score, tags, anchor and marks. It is plain data, copied, so a
  tool can draw the mix's graph from it or send it elsewhere. The playground's flow diagram builds
  from it.
- A mix's or transport's `rate` and `ramp` go below 0 under `history` with a tape: the mix
  replays backward what it showed, each sync a seek back, and stops at the earliest moment history
  reaches. Turning forward plays the tape on, and the mix is live again past its last recorded call.
- A mix takes `retargets: true` from a host that probes into its own object and will cue a voice
  `from: 'current'`. Its probes then keep each subject's last two poses, so the first such voice
  starts where the subject was and leaves at its speed, where it started from standing, and from
  rest where the voice before it was cut off that frame. It is off by default, since it costs a
  10,000-subject probe frame 35–70%.
- `Transport` reads its clock as a mix does: `time(timestamp)`, `when(time)`, and `timestamp`.
- `Hold.seek` takes `{ frame }`, as `Mix.seek` and `Transport.seek` do.
- An owner takes `track`, carried onto its marks and booked hits as a voice's is.
- A `BlendMember` takes `track`, in place of the spec's for that member alone.
- `RiseOptions`, the named options `Handle.rise` takes.
- `bind(mix, subject)` gives one subject its own `cue`, which takes no `subjects`, and a `drop` that
  cuts what it cued, then drops the subject from the mix. blits-quarks, blits-tone, and blits-rapier
  cue their emitters, sounds, and bodies through it.
- `Mix.mute` takes what a whole-voice `Handle.fade` takes: `at`, a mix time or `'rest'`, and
  `deadline`, beside `over`. Under `at: 'rest'` an owner fades at once with the other options,
  since it never rests on its own.
- `GpuSide.read(name, into)` copies the values into `into`, where it holds them, and gives it as
  `values`, so a host reading every frame makes no new arrays. At 1M subjects, four reads a frame
  handed back their arrays had no frame over 16.7 ms, against 11–19 of 300 without.

### Fixed

- A span held by a span, turned back by its handle and sought forward, stays turned back. The
  outer span's fits on the way retimed it to run forward; a span's refit now leaves a playing child
  its handle turned back alone, and fits it again once its handle turns it forward.
- The gpu engine keeps folding while a kernel for a newly met runner compiles, where it gave
  null for every channel: the last kernel runs the voices it can, and a `shaderPatch` voice it lacks
  is folded from its `at`, worked out on the CPU for each subject. A channel some other new voice
  writes, such as a staggered shader patch or a stock kind met for the first time, stays null until
  the kernel is ready.
- A seek through a history store back to while a staggered motion voice played finds the mix awake
  while a subject met inside its stagger is still unread. The voice came back from the store not
  knowing those subjects, so the mix read as inert before the subject moved.
- A group of voices naming 1M subjects leaving no longer costs a few 5–14 ms syncs as the mix
  takes it off its subjects.
- Voices naming many subjects start and leave in no time, playing or kept under `history`: at
  1M subjects the mix files a scene of four in under 0.1 ms where it took 82–130 ms (245–461 kept
  under `history`), and lets them go at once where trimming them off the tape took 197–296 ms.
- A motion voice on the gpu engine no longer stalls a frame every 2^14 ms of voice time: its rows
  move to a new anchor a share a frame, 1.2–1.7 ms at 1M subjects where it took 10.9–13.8.
- A rate change, ramp or seek on a staggered voice fading in on the gpu engine re-sends an origin per
  distinct delay, not one per subject: 1 KB, from 4 MB, for 256 delays over 1M subjects.
- A frame where voices naming the same many subjects start or end costs far less: at 1M subjects
  on the gpu engine, 3–5 ms where a scene of three starts and under 5 ms where one ends, from
  95–137 and 45–73 ms.
- A voice fading at rest leaves once its remaining subjects rest, even after `drop` took a subject
  it had reached and that never rested. It waited for its deadline, or forever without one.
- A weight or fade share that came out as −0 comes out as 0.
- `slew()` and `lag()` take no options: `slew(signal)` follows its input at once, where it threw.
- Writing `handle.weight` on a voice weighted by a signal multiplies into the signal's read, on the
  CPU and the GPU alike, for a blend member and an owner too. The write changed nothing before.
- Every `at` and `timestamp` field says first which clock it is on: phase, voice ms, mix time, or
  host time. `angle()`'s `turn` is in degrees by default where `matrix()` takes radians, and a
  glide's `ms` is a time constant, not a duration as a tween's is; both now say so.
- A keys patch whose easing is a function gives its GPU reason in full: "its easing is a function,
  which the GPU cannot run".
- A mix that has cued a `from: 'current'` voice keeps each subject's last two poses in one buffer
  for the whole mix, by the subject's chain, not a copy of the pose per subject per probe. A
  10,000-subject frame reads 20–24% faster and allocates about 1.25 MB less, through `probe` and
  `pull` alike.
- A `pull` of a list holding a subject out of the order its subjects were first read in, such as
  one a swap-remove moved, counts the frame's subjects at once rather than walking the list again,
  where no subject is listed twice: a 10,000-subject frame that drops and cues a subject reads 2%
  faster.
- A voice naming many subjects costs less in the frame it starts or ends. On the gpu engine, a voice
  naming the registered subjects in their order is answered without a lookup per subject, and a voice
  leaving the list no longer makes an array per subject it named. With 1M subjects on the gpu
  engine, a frame where three such voices start went from 209–260 ms to 110–154, and one where a
  voice ends from 72–105 ms to 30–62.

## 1.2.0

### Added

- A voice's handle reads where its clock is, `elapsed`, in voice ms: what `seek` moves. It counts
  every pass of a looping voice and reads NaN once the voice is done, so a slider can show where a
  voice is rather than keep a time of its own.

### Fixed

- The warning for a voice cued before the first sync judges the voice's end in mix time, by its
  rate, seek, and stagger: a slowed or staggered voice still playing no longer warns, and one
  sought past its end does.
- A `from: 'current'` voice cued on a channel or axis that was standing still runs its first
  segment as written, where it eased out of a standstill: a linear fade on a still fixture is
  linear again. One cued on a moving subject still leaves at the speed the subject had.
- The first `from: 'current'` voice a mix plays, read through `pull`, starts where the subject was
  in the last frame read and leaves at its speed, where it started from standing, and from rest
  where the voice before it was cut off that frame: `pull` keeps its last two frames' columns until
  a retarget asks the mix to keep poses.
- A shader patch's `pass_index` is an `i32`, exact to 2^31 passes, where as an `f32` it was exact
  only to 2^24, about 75 hours of a 16 ms loop. WGSL that does float math with it reads
  `f32(pass_index)`.
- On the `gpu` engine, a voice asks its `target` again for a subject dropped or brought back into
  it, as on the CPU, where it kept the first answer for good; a `target` reading state the host
  changes, such as `(s) => s.selected`, no longer folds differently on the two.
- On the `gpu` engine, a motion patch asks a subject's `from` and `velocity` once until it is let
  go of, where registering, rebuilding, and meeting it each asked again: one that is not
  deterministic, such as `() => Math.random()`, no longer starts the subject in one place and jumps.
- A read ahead over a span sought forward while turned back fits the span's children as the next
  frame does, on a copy of its own, where it skipped the fit and ended children the frame keeps.

## 1.1.1

No change to the engine. Released alongside blits-panel 1.1.1, which bundles weasel instead of
depending on it and takes this engine as an exact peer.

## 1.1.0

### Added

- A voice can name the `track` it plays on, so a tool that draws the score puts the voices sharing
  one on one row, as the lines a part sings. The mix never reads it; each mark and booked hit
  carries it as `track`, and `watched` reports it for each voice.
- A mix warns, outside production, when its first sync lands past the end of a voice cued before
  it with no `start`. Such a voice starts at 0 on the sync clock, so a page that cues before its
  first `requestAnimationFrame` and syncs to that frame's timestamp never shows it.
- A voice's `axes` gives each axis of a `vec` channel its own weight, multiplied into the voice's:
  `axes: { pos: [0, 1, 0] }` moves only y. In a role an axis is shared only among the members that
  weigh it, so a hold can take one axis of a position while clips keep the rest. Such a voice runs
  off lanes and off the `gpu` engine.
- The `gpu` engine warns once, in development, where two voices fold one motion patch at once, on
  one mix or two, which rebuilds the GPU's copy of the patch's runs every frame.
- `mix.trace` knows more shapes, where it read them every `grid` ms: a voice's fades in, out, set
  ahead, and turned back, at a weight of at most 1; a voice whose rate is ramping; and a `wave`.
  With `bends: true` each comes as its breakpoints and bends; without, a stretch whose reads fit a
  line comes as a line, as a fade over a still value does. A subject no frame has met yet takes
  its fade in from when it will be met. One stretch takes up to eight bends, where it took up to
  four voices' eased stretches.
- `mix.onSeek(fn)` and `transport.onSeek(fn)` tell a driver of every seek once it has landed,
  paused or not: the mix time it landed on, the last frame it kept, and whether it went back. A
  driver cuts what it logged after that frame, as a history store's `cut` does.
- `mix.call(label, fn)` puts a driver's own call on the tape: it makes `fn` now and again wherever
  the mix makes the host's calls again, on a seek forward, playing on after a seek back, and on a
  branch `switchBranch` picks. Like any host call, one made while calls lie ahead starts a branch,
  so a cue after a seek back leaves the driver's calls ahead behind as it does the mix's. What the
  mix does inside `fn` is made again with it, not recorded apart; a read ahead makes none.
- `checkDriver` checks a driver whose output follows the mix across a seek back and on again with no
  frame between, and, where the run gives a `call` the host makes on the driver once, that the
  call is made again past a seek back, left behind by a host call after the seek, and brought back
  by `switchBranch`. Its frames are 16 ms apart, where they were 1000 / 60, so every time it seeks
  to is exact.

### Fixed

- A voice cued backward under an owner turned backward, so running forward overall, showed
  nothing through its fade out once it reached its end; it now holds its last frame through the
  fade, as a voice running forward on its own does.
- Three or more `angle()` members of a role read the same in any cue order: they meet at the
  direction they average to, each taken the short way from there, where before each was lerped
  into the ones cued before it, so holds at 200°, 0° and 100° read 220° rather than 100°. Two
  members read as before, to rounding. On the `gpu` engine, an angle three or more members of
  one role write stays on the CPU.
- On the `gpu` engine in development, a motion voice's first fold no longer folds a second time at
  the next `channel()` or `read` in its frame, and the check comparing that fold with the CPU
  destroys its staging buffer when the device refuses the map, and reports an error reading it
  back rather than leaving an unhandled rejection.
- `gpuOf(m).read` lets go of a channel's last copy once it goes unread and too old to give, rather
  than holding it, about 32 MB for 1M subjects of eight numbers, until `subjects()` or `close()`; and
  after a stretch of frames with no fold, it no longer copies the old fold only to turn it down.
- On the `gpu` engine, a motion change made to a subject after a seek back before its voice's cue,
  or after the subject's `drop`, is timed as on the CPU, which holds no record of it then, rather
  than as if the GPU's last fold had met it.
- The `gpu` engine folds a `keys` patch whose first stop is eased by a function, which no segment
  reads, rather than leaving it on the CPU.
- The `gpu` engine keeps a frame's fold on the CPU, with a reason in `reasons()`, where its output,
  subjects or table buffer would pass the device's `maxStorageBufferBindingSize`, rather than
  failing to bind them.
- While the `gpu` engine's kernel compiles, a motion voice with a change waiting no longer starts
  the fold over at every `channel()` or `read` call.
- The `gpu` engine folds a voice waiting for its start that freezes before it, as the CPU does,
  rather than showing nothing where the voice holds its first frame, or the frame a seek ahead put
  it at.
- A `quat` channel's keyed stops and role blends interpolate into an array the read already owns,
  as `vec` does, not a new one each read. Off lanes, a keys voice writing a quat over 10,000
  subjects allocates about half as much a frame and reads about 10% faster.
- With a history `store`, a seek back past memory to a frame after which the host sought an owner
  forward leaves the children that seek crossed waiting for the next frame, as a seek within
  memory does. A later forward seek of the same owner aged the record out with memory, so the
  seek back started them from the owner's clock as sought.

## 1.0.0

### Added

- A shader patch can declare per-voice `tables`, read in WGSL as `table_<name>(x, y)` and in `at` as
  `params.<name>(x, y)`, with contents bound through `with`.
- The `gpu` engine folds `angle()` channels, each value taken the short way round as on the CPU,
  and a role's members blended the short way too.
- The `gpu` engine folds `wave()` voices.
- The `gpu` engine folds `keys()` voices, a blend-mode color channel's stops interpolated as the
  channel does, straight across OKLab or round the hue, and a role of its voices blended the same.
- The `gpu` engine folds `tween()`, `spring()` and `glide()` voices, committing a `to()`, `set()`
  or `push()` at the subject's time, as a read on the CPU would, even where nothing reads the
  subject there.
- The `gpu` engine folds a voice that reaches only some of the registered subjects,
  through `subjects` or `target`.
- The `gpu` engine folds voices that stagger their subjects, for every patch the gpu engine runs.
- The `gpu` engine folds voices that owners hold, spans and arcs included, and voices weighted by a
  signal: a `level()` is read once a frame, and any other signal, `input(read)` included, is read for
  each subject on the CPU. A voice stays on the CPU, with its reason
  warned once in development, where its signal keeps state per subject or sends events, it is a blend
  member, its signal or an owner's is an input that `history.inputs` records or that does not report
  its changes, or an owner above it is weighted by a signal read per subject.
- A shader patch's `wgsl` can read `lag`, how many ms the subject's time trails the voice's.
  The name is taken in every shader patch body, so one that declares its own `lag` no longer
  compiles.
- `gpuOf(m).read(channel)` resolves with a channel's values from the GPU for the registered
  subjects, from the previous frame, without waiting on the fold being made; `null` where the GPU
  does not fold that channel.
- `gpuOf(m).reasons()` lists each voice the `gpu` engine's last fold left on the CPU, by its
  `name`, with the channels it writes and why, in production builds too, and gives one entry with
  no voice where a frame has more roles than the GPU folds.

### Fixed

- Under the `gpu` engine, a playing voice whose own weight is the number 0 no longer keeps the
  channels it writes on the CPU, since it folds nothing there either; raising its weight moves them
  back. A role member, a voice fading to rest, and one that keeps state at weight 0 still keep
  their channels on the CPU.
- `gpuOf(m).channel()` folds again after a cue, stop or other change made without a sync, and
  after its kernel finishes compiling, rather than giving the last fold until the next frame.
- The `gpu` engine no longer checks every registered subject against each voice's `subjects`
  every frame. A frame of four voices over a million subjects took 65 ms, and now takes 0.55.
- The `gpu` engine keeps a voice on the CPU, saying why, where its numbers or its subjects' runs
  would pass the largest storage buffer the device binds, rather than failing to bind; and it
  reads a voice's place in those buffers exactly past 2^24 numbers.
- The `gpu` engine folded a `target` voice into every registered subject, including those its
  `target` turned away.
- Closing a mix the `gpu` engine made destroys its GPU buffers and stops it listening to its
  motion patches and its voices' clocks, rather than leaving the buffers for garbage collection
  and a patch still telling the closed mix of every `to()`.
- In development, losing the GPU device while the `gpu` engine checked a runner's first fold
  against the CPU left an unhandled promise rejection (0.18.0 to 0.20.0). The check is now dropped.

## 0.20.0

### Added

- `Transport.history`, the history a transport keeps for every mix on it, as it was made with.
- `mix.played`, the mix time its syncs have played, each counting no more than `maxDt`, with
  nothing for a seek or a `rebase`. A driver owing output per mix time, as blits-quarks does,
  owes the difference since its last write, exact through seeks, rate ramps and long frames.
- `checkDriver` in `@msb235/blits/testing`, for a driver's own tests: it plays a scene the driver
  gives alone and on a shared transport, paused, across a `rebase` over a hidden tab, across a seek
  back and on, and on for long enough to see what it keeps grow, and says in a sentence each what
  a host could not rely on. `docs/drivers.md` lists what a driver has to handle, which of it this
  checks, and what is left to the driver's own tests.

### Fixed

- `trace` no longer puts a second point a hair from the window's end where a voice's breakpoint
  falls within rounding of it, as a clock moved by `rebase` or a seek lands, and a bend that only
  touches the window there does not bend the stretch before it. blits-tone wrote a breakpoint and
  the window's end as two points 1e-12 ms apart, or split a straight line for a bend outside it.

## 0.19.0

### Added

- `mix.time(timestamp)` and `mix.when(time)` convert between a host timestamp and mix time
  through the mix's rate and any ramp of it, as the clock stands at the last sync. A host
  scheduling ahead on its own clock lands where the mix will be while the rate ramps.
- `trace`'s `bends` option: a stretch whose shape is known but not straight, a `keys` stop eased
  other than `linear` or a tween's stretch, comes as its two ends and a `Bend` in `run.bends`,
  whose `off(u)` is how far the value stands off the line between them, rather than as reads every
  `grid` ms. Up to four voices' bends may overlap in one stretch.
- `trace` knows more shapes exactly: a `tween` with no retarget timed inside the window, a stop
  eased by `steps` (its jumps come as breakpoints, with or without `bends`), and a voice whose rate
  ramp finished before the window.

### Fixed

- A mix seek back to a frame after which the host sought an owner forward leaves the children
  the seek crossed waiting for the next frame, as they were live, and the next frame passes them
  in order again. It started them from the owner's clock as sought and forgot the pass, so an
  overrunning span turned back and sought forward fitted to 4279 ms on a seek forward where it
  had played to 4798.75.
- `project` and `trace` read a tween retargeted with no time from when it was retargeted, for a
  subject nothing has read. They left it out, so a host that never probes such a subject, as
  blits-tone does, never played the retarget.
- `pull` counts the subjects it reads from the lanes once a run, not once a subject, when nothing
  has probed the mix yet this frame. 10,000 one-subject tween voices read by `pull` (`tweens^`)
  take 0.127 ms a frame against 0.132, and one tween voice over 10,000 subjects (`weasel^`) 0.190
  against 0.197; with one subject leaving and one arriving every frame (`turnover^`) a frame takes
  0.196 ms against 0.192 (teitou, medians of nine runs of 5,000 frames, each in its own process).
- A tween voice over many subjects folds a subject's landed tween's end as it stands, without
  reading its clock or easing it, until its stretch or its subject changes or its voice time reads
  earlier than when it landed. `weasel^` takes 0.186 ms a frame against 0.193 (teitou, medians of
  nine runs of 5,000 frames, each in its own process); other rows are unchanged.
- On lanes, a subject whose spring or tween has a retarget waiting reads only that voice on the
  general path, where no laned voice after it writes the same channel; its other voices still read
  the lanes. Every voice of such a subject was read again on the general path after the lanes had
  already filled it, so a host retargeting many subjects each frame read them slower with lanes
  than without. The stress heatmap (5,000 springs retargeted at 20-60 Hz, three `ink` voices
  weighted per cell) reads in 5.40 ms a frame with lanes, from 5.84; it reads 3.78 without.
- `inert` stays false after a seek back while a motion voice has a subject it met inside its
  stagger and has not read since the stagger ran out. The seek forgot such subjects, so a frame
  loop sleeping on `inert` could sleep through the subject's motion.
- A span held by a span, turned back and sought forward, passes the children the seek crosses in
  order, as a reel turned back does. Its own span's fits on the way retime it as playing through
  would, and that retiming stands after the seek.
- A child whose handle writes its rate every frame keeps at most the 256 latest clocks for its
  owner to run back over, as a voice keeps at most 256 past clocks. It kept one for every write at
  a new moment, without bound; a write of the rate it already has keeps none. An owner run back
  past the oldest kept runs the child on that one.
- A child whose handle changed its rate reads, as its owner runs back over the change, what it
  read going forward, and takes the change again where it was made going forward. It ran back at
  its latest rate, before the change as after it. Only a span's fits were kept this way.

## 0.18.0

### Added

- `@msb235/blits/gpu`: the `gpu` engine, which folds voices on the GPU with WebGPU into buffers a
  host draws from. A `shaderPatch` carries its math twice, as WGSL and as a JS `at`; `gpuOf(m)`
  registers the subjects and gives each frame's buffer per channel. A voice runs on the GPU when
  its patch is a shader patch, its weight a number, and it reaches every registered subject; any
  other voice, and every CPU path (`probe`, `pull`, `project`, `seek`), runs as `mixer` runs it.
  The GPU folds `sum`, `mul`, `max`, `min`, `norm`, the number channels `screen` and `darken`,
  `vec` of those, `color()`, and all 25 color blend modes. `OVER_WGSL` lays a color pose over a
  base in a host's shader as `toHex` does.
- `Watched.knows(subject)`, whether a mix has met a subject, read through `probe` or `pull` or
  named by a voice, without the mix being watched, so a debugger can tell which mix a picked
  subject belongs to.

### Fixed

- On lanes, a role on an ordered blend mode lerps its first member's color in as it is, as the
  general path does. Lanes laid it as a layer first, clipping it to sRGB, so a color outside sRGB
  folded slightly differently with lanes on and off.
- A seek back finds a voice playing that a forward seek before it played to its end. The forward
  seek counted the voice done in the frame it seeked from, so seeking back to that frame left the
  voice out: scrub back, forward past a hop, and back again, and the hop was gone.

## 0.17.0

### Added

- Blend modes for both color types: `color(multiply())`, `color(screen())`, `color(add())`,
  `color(lighten())` and `color(darken())`, and the same under `ink`, which travels round the hue.
  Each voice is a layer blended in linear sRGB, its weight times its coverage its opacity. The pose
  is the one layer the voices add up to; `toHex(pose, under)` blends it onto `under`, `css(pose)`
  gives it opaque, and the new `blendMode(pose)` names the CSS `mix-blend-mode` to lay it on with.
  They run on lanes. `multiply`, `screen`, `add`, `lighten` and `darken` are also numeric channels.
- Four blend modes whose layers depend on what is under them: `color(overlay())`,
  `color(softLight())`, `color(hardLight())` and `color(difference())`, and the same under `ink`.
  The pose keeps each voice's layer in voice order, the first cued at the bottom, and
  `toHex(pose, under)` lays them over `under` in that order. It has room for four layers a subject,
  or as many as `overlay({ layers })` gives; a voice past that is left off, with a warning outside
  production. `css(pose)` gives one layer at its opacity, or several layers' average; `blendMode`
  names `overlay`, `soft-light`, `hard-light` or `difference`. They run on lanes and `pull`. The
  four are rules for a color channel only: as a channel of numbers they throw.
- Sixteen more ordered blend modes, kept and laid the same way. From CSS: `colorDodge()`,
  `colorBurn()`, `exclusion()`, `hue()`, `saturation()`, `colorMode()` (CSS's `color`, renamed
  because `color` is the channel it goes in) and `luminosity()`. From image editors, with no CSS
  mode, so `blendMode` gives `normal`, warning once per mode outside production, and only `toHex`
  lays them: `subtract()`, `divide()`, `linearBurn()`, `vividLight()`, `linearLight()`,
  `pinLight()`, `hardMix()`, `darkerColor()` and `lighterColor()`. `hue`, `saturation`,
  `colorMode` and `luminosity` trade hue, chroma and lightness in OKLab, not CSS's HSL-like space,
  so they differ from the browser's; `darkerColor` and `lighterColor` compare OKLab lightness.
- `min()`, where the smallest contribution wins, resting at the top of its bounds or at 1, a weight
  fading a contribution toward that rest.
- `norm()`, which combines contributions as the `power`-th root of the sum of their `power`-th
  powers, between `sum` at power 1 and `max` as the power grows, resting at 0. The default power
  is 2.
- `affine()`, a 2D transform held as the six numbers of CSS `matrix()`, composed in cue order with
  the first cued outermost, and weighted and interpolated by its parts, the rotation the short way
  round. `matrix({ x, y, rotate, skew, scale, scaleX, scaleY })` builds one. It runs on lanes.
  `partsOf(m)` gives those parts back, so `matrix(partsOf(m))` is `m`.
- `layersOf(pose)`, an ordered blend mode's layers as CSS colors, bottom first.
- `Watched.kinds`, each channel's `kind` in kit order, so a debugging tool can tell a color channel
  from four numbers.

### Fixed

- A voice's `seek` throws a `RangeError` for a time that isn't a finite number. Seeking to `NaN`,
  such as a transport's `now` before its first sync, left the voice showing nothing.
- `patch` takes `clone` and puts it on the patch it makes. It took `state`, `step`, `pack` and
  `unpack` but not `clone`, so a stateful patch built with it was always copied by
  `structuredClone`, which breaks a state holding a class instance.

## 0.16.1

### Fixed

- A child anchored to a sibling under an owner at rate 0 plays where its anchor puts it when the
  owner is sought forward past both. Its anchor's time went through mix time on a clock standing
  still, which maps every time it has passed to the seek's moment, so the child was placed at the
  time sought plus its offset and never played.
- `inert` reads false while a motion voice has a subject it met inside its `stagger` and has not
  read since, which moves once it is probed. It read true, so a host that stops on `inert` stopped
  a subject that had yet to start.
- A span's child whose cue a seek back plays again waits for the span's fit, as it did when first
  cued, so the span lays it out as before. It started at once wherever its span's clock had passed
  the start the fit first gave it: the fit then took it for ended, so it skipped nothing else, or,
  in a span running back, the child ran back to its start and left.
- A child its owner's seek put back before its start stays where it was through a mix sought back to
  after that seek: a later fit keeps it in its place, and an anchor does not place it again. The
  seek took it for one still to start, so a span laid it out afresh, and a child anchored to a
  sibling's end was placed again from that end, and played on as if its owner had not been sought.
- A voice cued while the mix is paused, its `start` a host time still ahead, waits for that time
  again when a seek back plays its cue again. It started at once, at the paused mix time, since
  the voice was taken for one cued while the mix slept and its start was moved to the next sync.
- A span whose budget runs out between two frames fits again from that moment, in turn with its
  siblings' starts and ends: a child it places at a start already passed starts in that frame, and
  one queued after it starts where it lapsed at any frame rate. The span lapsed only after the
  frame had started its siblings, so a sibling whose old start the frame passed kept it, and one
  placed in the past waited a frame to start.
- An owner running back holds a child placed where its clock stands unplayed, whether or not a
  frame lands there. An owner cued backward with a child at 0 started that child, ended it, and
  left with it only when a frame fell exactly on the owner's start; otherwise both waited for good.
- A read ahead that throws partway, on a call the tape holds that it cannot play, puts the tape
  back. It left the live tape moved past the call, so a later seek restored the wrong state.
- Under `history`, a voice faded out of one subject is let go when history lets it go. The mix
  held every such voice for good, and each `drop` walked them all.
- What `prepare` loads is let go once `history.ms` of mix time passes without a seek or read
  taking it. Until one did, the mix kept every record paged since, for good.
- `trace` of a voice sought past its end, with a `fade.out`, follows the fade from the voice's
  start, where the mix runs it. It called the run exact and read 0 throughout.
- `weightOf` with lanes on reports the weight a subject was given when its voice moved onto a lane
  after the subject's probe that frame. It reported 0.
- A `pull` right after two or more cues folds the new voices in voice order, as a probe does. It
  folded them newest first, which on a `mul` or `sum` channel could differ in the last bit.
- An owner's fade in counts from when the owner started, under an owner turned back or slowed.
  It was worked out again each frame from where the outer owner's clock would next reach the
  inner owner's start, so a clip under an inner owner with a fade in vanished when the outer
  owner turned back, and slowing the outer owner jumped the fade to its end.
- A fade set for now or earlier, on a voice whose owner runs back, begins then. It was put off to
  when the owner's clock would come back to the voice's start, playing at full weight until then.
- A fade in stands still while a fade out runs, and climbs on from there after `rise`, rather than
  jumping to where its clock had reached. A subject's own fade out stops its fade in climbing too,
  as the voice's does; before, the two multiplied into a rise.
- A span child with `faster` or `slower` at `Infinity` is retimed to fill its span. It got a rate
  of Infinity, jumping to its end, or 0, and was skipped as never fitting.
- A `from: 'current'` voice whose stop lists fewer axes than its `vec` channel reads the missing
  axes as the lerp does. They read NaN.
- `spring` and `glide` throw for an infinite parameter. A glide with an infinite `ms` or
  `stiffness` read NaN, and a spring with infinite `damping` or `mass` jumped to its target.
- A role member at weight 0 holds its role's place whatever its patch's form, and a band switched
  off by a frame at weight 0 stays off when the weight comes back between `off` and `on`. A `keys`
  member at weight 0 was read and so held the role's place; any other was not, so its role folded
  at the next member's place, which on a `last` channel changed which value won, and the role's
  band, along with every band in a mix with a role in it, survived the frame at 0.
- A frame with span children in it costs less than before this release's span-order fixes, which
  had made it about 5% dearer: a child's visit reads its owners' clocks once, and the voices
  visited every frame, which include every voice an owner holds, are kept in a list of their own
  rather than sifted through the due queue's heap and sorted each frame. The new `spans` bench row,
  ten staggered clips cued under one owner every four frames, reads 5.0% faster than with the
  fixes (0.141 to 0.134 ms a frame) and 3.4% faster than before them (0.179 to 0.173 on another
  node), 7 rounds each, U 7.
- A voice an owner holds, first read while the owner runs back, shows at once instead of waiting
  on its fade in. The fade in counted from where the owner's clock, running back, would next reach
  the voice's start, a time still to come, so the voice read nothing until then.
- An owner sought forward passes the span children it crosses as played straight through,
  whatever its rate: they start and end in order, and their span fits from each end. Sought ahead
  while turned back, it started them in the order its clock running back put their starts, last
  first, and ended none; turning forward later ended them all at once, out of order, and a span
  holding spans left in a later frame at a time still to come, so a mix sought back left it
  fading and its clips silent. A timeline's reel jumped ahead in reverse played its scenes slowed
  and overlapping.
- A span child kept quiet at its start, its owner having run back to it, comes back and ends in
  turn when a seek of the owner takes it past its end, and its span fits from that end. It stayed
  quiet, so the children playing past it kept the rate they had before its end.
- Under `history`, an owner another owner holds no longer leaves once none of its children plays:
  it stays with its own owner, quiet, so turning the outer owner back brings back a clip under an
  owner inside it, as it does a direct child.
- A span an owner ran back over keeps the layout it made going forward. Before, each child it ran
  back to the start of fitted the span again from there, and so did a seek back into it, counting
  the children waiting for the clock to come back as playing: the ones still to start moved
  earlier, and the playing ones changed speed.
- A span lays out its children the same at any frame rate. When a child ended between two frames,
  its span fitted again from that moment, and a sibling whose start had passed by then, but which
  no frame had started yet, was placed again from there at a new start and rate: two children of a
  `stagger` span read 420 stepped every 10 ms and 389.47 every 25 ms.
- A voice under an owner whose rate ramps through 0 (from forward to back) ends where its passes
  run out while the owner still runs forward. The time was taken as never, so it ended at the
  frame that noticed, and a span holding it fitted again from there, its layout following the
  frame rate.
- A placement whose names make a loop is taken where no mark in it waits on itself: a cue whose
  `out` is its follow's `start`, the follow starting off the cue's `coast`, was refused as waiting
  on itself, since the check followed every name whatever mark it asked for. A voice's `start`,
  `in`, `coast` and the marks placed inside it wait only on what places its start; its `out` and
  `end` on that and what places its out.
- A placement that waits on itself through a query by tag or by channel is refused at `cue`, as
  one through names is: a voice starting after the one tagged `b`, cued beside one tagged `b`
  starting after the one tagged `a`, was taken. A query is followed to the voices it can pick at
  the cue, the voice being cued among them.
- A voice no owner holds, placed by a timestamp in its anchor, stays where it was placed through a
  seek back. Each placing read the timestamp against the mix's offset at that moment, which a seek
  moves, so after `seek(1000)` from 2100 an owner anchored to start at 2000 had started at 900, and
  one anchored to end at 4000 left at 0. The timestamp is now read against the offset in force when
  the voice was cued, as a plain `start` is.
- Under `history`, a span an owner holds no longer leaves once its budget is out and none of its
  children plays: it stays with its owner, quiet, so turning the owner back brings back a clip
  under a span, or under a span in a span, as it does one under an owner.
- A child cued into a span an owner ran back over queues after the children it holds. The span
  was fitted again at the cue, counting the children waiting for the clock to come back as
  playing, so the new one started beside them. No fit, from a cue, an arc, a sibling leaving or a
  seek, moves a span run back over until the clock passes it again.
- A child whose rate a fit changed reads, run back over by an owner, what it read going forward. Its
  clock read the new rate all the way back past where the fit changed it; it now runs back on the
  clock it had before, and forward again the fit changes it at the same place.
- An owner sought past a span's child fits the rest of the span from where that child ended. The
  owner's clock now put the end before the mix began, where a span read its own clock as 0, so the
  children still to come were laid out from the span's start: a timeline's reel jumped into its
  fifth sequence started the third scene beside the second.
- A span whose children end in one frame fits from each end in the order they came. They were
  taken in cue order, so an end the frame noticed first could be one that a fit from an earlier
  end would have moved, and two children of a `stagger` span read 509.5 stepped every 50 ms where
  1 ms steps read 525.3.
- A child a fit skipped reads, once its owner is sought or run back before the skip, what it read
  going forward. One skipped while playing kept its jump to its end and read on from there, and
  one skipped before it started, placed at its end at its start, played its passes backward from
  its start.
- A span child its owner ran or was sought back over takes the change a fit made to it again as
  the owner's clock comes forward to it, as the layout made going forward stands. The span was
  fitted again there instead, with the children it had skipped counted as still playing or left
  out, so the ones it had skipped together with them played on, slowed, beside them.
- An owner sought past a span lays the span out in that frame as played straight through. Its
  children that started and ended in the frame were taken in cue order once their span had started,
  each started and ended in one step, so a fit from one end missed the children it should have
  moved.
- A span its owner was sought back before keeps the layout it made going forward, as one run
  back over does. A child's end there fitted it again with the children ahead, left quiet by the
  seek, counted as gone, so the playing ones slowed to fill the span.
- A mix sought back into a span plays on as it stood at that moment. A seek fitted every span
  again from the moment sought, which a span played straight through is not, so its children's
  rates followed where the seek landed. A span's end and `result` are now kept with its history and
  put back by the seek.

## 0.16.0

### Added

- `ink()`, a color channel for colors that stand for a meaning (a status, a level, a team), beside
  `color()` for colors as the real world shows them. It takes the same `oklab()` values. It travels
  round the hue the short way, and overlapping voices blend round the hue too: the pose holds
  `[Σw·L, Σw·a, Σw·b, Σw·C, Σw]` and shows the hue of `Σw·(a, b)` at the average chroma, so red and
  blue at equal weight show a vivid purple rather than the grayed one `color()` shows. Near-opposite
  hues swing round the wheel as their weights cross. `ink(last())` replaces, traveling round the
  hue, and holds four numbers. `toHex` and `css` read a pose of either length. Both run on lanes.

### Changed

- A `tween`, `spring` or `glide` on an `ink`, or on the deprecated `color({ lerp: 'oklch' })`,
  goes round the hue rather than straight across each OKLab axis through gray. A tween reads as the
  channel's lerp along its easing; a spring and a glide are solved in lightness, chroma and hue
  with coverage alongside, so velocity carries through a retarget and the path bends rather than
  starting over. What the patch takes and reports stays premultiplied OKLab, four numbers. A glide
  with `bounds` on such a channel is refused at `cue`. Lanes read it as the general path does, to
  the bit; such a voice on one subject no longer joins a crowd. `color()` is unchanged.

- Under `history`, turning an owner back (a rate below 0) brings back the children that already
  left, so playback reverses completely. A child an owner holds no longer leaves when its passes
  run out: it fades as before, then stays with its owner, `live` and showing nothing, until the
  owner leaves, and comes back, climbing over its `fade.out`, once its clock is back in its
  passes. Its `done` now resolves when its owner leaves rather than at its own end. The owner
  leaves when it did before, and without `history` nothing changes.

### Deprecated

- `color({ lerp })`: `lerp: 'oklch'` is `ink()`, which also blends overlapping voices round the
  hue, and `lerp: 'oklab'` is `color()`. It keeps its old behavior for this release and warns once.
  The playground loads compositions saved with it.

## 0.15.1

### Added

- `mix.trace(from, to, { grid })` reads the mix over a window of mix time without moving it, and
  `trace.of(subject, channel)` gives a channel of one number as a `Run`: points joined by straight
  lines, two points at one time for a jump, and `exact` where the lines are the mix's own values
  throughout. Where every voice feeding the channel is a `keys` voice of known shape (plain number
  stops eased `linear`, a number weight, a steady rate, no fade under way), the points are its own
  breakpoints; elsewhere the run is read every `grid` ms, default 5. One trace shares its reads
  across subjects. `Run`, `Trace`, `TraceOptions` and `NumberChannel` are exported.

### Changed

- A voice cued with `subjects` asks `stagger` for each of them at `cue`, not on first sight, and a
  finite loop ends once its latest-staggered subject is done whether or not the host has read that
  subject yet. A read ahead now sees the same end as the live mix. A voice reaching its subjects by
  `target` still ends by the subjects it has met.

### Fixed

- One-subject tween voices cost about a fifth less a frame once they have landed: a fill folds a
  landed tween's end as it stands, without reading its clock or easing it, until its voice, its
  stretch or its subject's delay changes or the clock reads earlier than when it landed. 10,000 of
  them read by `pull` (`tweens^`) take 0.235 ms a frame against 0.296, `churn^` 0.301 against
  0.356 and `turnover^` 0.419 against 0.458 (studio, medians of seven runs of 5,000 frames, each in
  its own process); one tween voice over 10,000 subjects (`weasel^`) is unchanged.
- A crowd of one-subject `keys` or `fn` voices applies its voices' freezes in the fill's own loop
  rather than through a call a row. 10,000 `keys` voices read by `pull` (`keyses^`) take 0.449 ms
  a frame against 0.479, and allocate 6 kB a frame against 162 (studio, medians of seven runs of
  1,500 frames, each in its own process); the same voices freezing at both ends (`frozen`,
  `frozen^`) are unchanged.
- `pull` over a list whose order has drifted from the order the mix first saw it in, as a list
  kept dense by swap-remove does, writes rests in a few runs, not one per short stretch of
  subjects. With one subject leaving and one arriving every frame (`turnover^`), a frame takes
  0.253 ms against 0.262. Teitou, medians of seven runs of 5,000 frames, each in its own process.
  Other rows are unchanged.
- A list kept dense by swap-remove stays in the mix's own order for `pull`: a subject moved into
  the place a dropped one left takes the number the drop freed, so `pull` reads the list in long
  runs. `turnover^` takes 0.223 ms a frame against 0.263, close to the 0.210 of `churn^`, which
  replaces voices without reordering anything (teitou with the node to itself, medians of seven
  runs). The other rows are unchanged. A mix that keeps history, or has roles or a bound on its
  lanes, keeps the old order.

## 0.15.0

### Breaking

- `Setting`'s fields are `readonly`, so a patch or signal that assigns to
  `setting.weight`, `dt` or any other field no longer type-checks. The mix reuses one setting per
  voice across subjects, so such a write already reached whatever it called next. A patch's
  `state` is still its own to change in place.

### Changed

- A locus is now a **role**, `VoiceSpec.role`: voices in one role are alternatives, so whichever
  plays it, the subject shows one performance, not two stacked. `locus` is still taken as `role`
  for one release, deprecated, and the mix warns once outside production; a voice given both with
  different values is refused. The mix option for tags that act as roles is `roles`, and `loci` is
  taken the same way. Errors and warnings say role.

### Added

- `within` on a cue: a circle `{ x, y, r }` (the type `Circle`) the host moves, outside which the
  voice's weight signal is 0, so the mix gives those subjects nothing without calling the signal for
  them. The host gives the subjects' positions with `mix.plot(subjects, xy)`, two numbers a subject
  read in place, and calls `mix.moved()` after writing new ones. Positions hold an object subject
  weakly, and `drop` takes a subject's away. Outside production the mix warns once if the signal is
  above 0 just outside the circle, which would cut it off there. A voice naming its `subjects` and
  a role member, an owner's child, a motion, a patch keeping state and a `from: 'current'` voice
  take it; a patch that steps still steps outside the circle, and a `from: 'current'` voice still
  takes its base there, as each does at weight 0. Under history a bound reads as its signal does:
  live on a read back, or with `inputs`, as the signal's recorded reads, a 0 recorded for each
  subject read outside.
- `within` also takes a finder of the host's own, `{ find(out) }` (the type `Finder`), over any axes
  or none: once a frame `find` writes into `out`, an `Int32Array` the mix lends it, the indices of
  the subjects the signal can be above 0 for, and returns how many. A circle and a finder share one
  path through the mix.
- `mix.place(subject)` gives a subject its index, which a finder names it by: the one it has, or a
  new one. It keeps it until `drop`, or for an object until it is collected, and the index then goes
  to the next subject placed. `plot` hands out indices too, in its list's order. With no `plot`,
  `put` writes into positions the mix keeps itself, and a placed subject has none until then.
- `mix.around(circle, { ease })`, a weight signal over the plotted positions: 1 at the circle's
  center, falling to 0 at `r` along an easing, linear by default. A voice it weighs is bounded to
  the circle as if cued `within` it, with no check for a clipped signal, from the first `plot` if it
  was cued before one.
- `mix.put(subject, x, y)` moves one subject, for a host where few move at once. It writes into the
  array `plot` was given, so it mixes freely with writing that array and calling `moved`, or with no
  `plot`, into the mix's own, and keeps the grid as built until a sixteenth of the subjects have left
  their cells. It throws for a subject with no index, or one past the array `plot` was given.
- A watched mix's `voice(handle)` gives `within`, the circle a voice is bounded to by `within` or
  an `around` weight, or its finder, the host's own object, or undefined for none. blits-panel draws
  circles only.
- `color({ lerp: 'oklch' })` and `color(last(), { lerp: 'oklch' })` run on lanes, where they took
  the general path. The pose is the same to the bit.
- `mix.pose()` makes a new empty pose for `probe`'s `out`, holding each channel with a rest in kit
  order. Made once and probed into every frame, its numbers are written without allocating, where
  an `out` made as `{}` can box each one: about 310 kB a frame less on a 10,000-subject scene.
- Named, exported types for option bags and return values that were written inline, so each can
  be read on its own: `LastOptions`, `NumberTuple`, `Layout`, `OverrunOptions`, `MotionOptions`,
  `SpringOptions`, `GlideOptions`, `TweenOptions`, `Spring`, `Glide`, `Tween`, `SpringSpec`,
  `GlideSpec`, `TweenSpec`, `Input`, `Level`, `SlewOptions`, `LagOptions`, `Band`,
  `AnnounceOptions`, `TapeOptions`, `Taken`, `VoiceFade`, `SubjectFade`, `RegistryChange`,
  `WatchedHistory`, `WatchedVoice`, `Probed`, and `Pulled`. `Moving` and `Signal` are interfaces now,
  of the same shape.

### Fixed

- A host writing into a pose `probe` handed back without `out` no longer changes where a later
  `from: 'current'` voice starts, or the speed it starts at: the mix keeps a copy of that pose, not
  the object itself.
- Probes of subjects on lanes cost 4 to 10% less a frame: the copy of laned values into the pose
  stores each channel under its own name, written out once per set of laned channels, where one
  store by a varying name went through V8's generic path. A voice over 10,000 subjects replaced
  every frame (`swap`) takes 1.632 ms a frame against 1.739, its keys form 1.165 against 1.259, and
  a probe then `atRest` of each subject (`probed`) 1.333 against 1.487 (teitou, medians of nine
  runs, each in its own process). A pose the mix makes itself, for a probe without `out`, `atRest`
  or `pull`, is now a plain object of the mix's own shape holding each channel with a rest in kit
  order, so its numbers are stored unboxed. Under a content security policy that refuses
  `Function`, the copy is the loop it was, and the mix asks only once, so a page sees one
  violation at most: each refused `Function` fires one, caught or not.
- A weight signal on lanes is handed, after a stretch of frames at weight 0, the `dt` since its
  last read, as it is off lanes. It was handed the gap since the subject last had a delta.
- Tweens read by `pull` cost about a twentieth less a frame: a probe holds its subject for the
  next fill only while fills look subjects up, which bare tweens never do, and a motion voice's
  fill reads each subject's flags once and weighs a shared fade once. 10,000 one-subject tween
  voices (`tweens^`) take 0.285 ms a frame against 0.300, and one tween voice over 10,000 subjects
  (`weasel^`) 0.369 against 0.391 (keiei, medians of seven runs of 5,000 frames, each in its own
  process); other rows are unchanged.
- 10,000 one-subject tween voices read by `pull` (`tweens^`) cost about 7% less a frame, 0.163 ms
  against 0.175: a crowd row's fill checks once, not every frame, that its stretch is numbered and
  its subject met (teitou, medians of nine runs of 5,000 frames, each in its own process).
- Starting voices allocates about 400 B less each: a voice's `subjects`, given as an array of
  distinct subjects, is copied without being iterated, and voices of a patch writing one channel
  share their channel slots. 10,000 one-subject voices' first frame takes 20.7 ms against 23.5 for
  tweens and 8.9 against 10.8 for fns (teitou, medians of nine rounds; `bench/start.mjs`).
- A mix with no tape no longer makes the closures that record the host's calls only to drop them:
  a cue, a `drop`, a motion change and every handle write each made one. A voice cued and replaced
  leaves 11.7 KB of garbage against 12.4 (keiei, medians of three alternated passes of
  `bench/churnwho.mjs 5000`); frame cost is level.
- A stateless fn voice over every subject cued between frames costs about a quarter less on the
  frame its subjects first meet it: their probe makes its first call on its lane and folds it into
  the lanes' values, where it was folded on the general path. A voice over 10,000 subjects
  replaced every frame among a tween voice per subject (`swap`) takes 2.67 ms a frame against
  3.67, and allocates 2.0 MB a frame against 2.8 (msb-uai, medians of seven runs of 3,000 frames,
  each in its own process).
- That frame costs about a sixth less again where every subject was probed the frame before: the
  voice's lane takes every subject when it opens, and the fill makes each one's first call, where
  each probe met the lane and made it. `swap` takes 2.19 ms a frame against 2.64 (msb-uai, medians
  of seven runs of 3,000 frames, each in its own process); other rows are unchanged.
- A `keys` voice over every subject cued between frames gets both: a probe meeting its lane reads
  it there, and where every subject was probed the frame before, its lane takes them all when it
  opens. A keys voice over 10,000 subjects replaced every frame among a tween voice per subject
  (`swapkeys`) takes 1.21 ms a frame against 2.26 (teitou, medians of seven runs of 3,000 frames,
  each in its own process); other rows are unchanged.
- A `keys` voice per subject read by `pull` costs about a sixth less a frame: rows whose stops
  share their phases and easings, at the same phase, find their segment and ease it once rather
  than once a row. 10,000 of them (`keyses^`) take 0.270 ms a frame against 0.327, and allocate
  half as much (teitou, medians of nine runs of 5,000 frames, each in its own process). A lane fill
  also reads a subject's last-read stamp only where the weight it keeps for `weightOf` could
  change, which takes `weasel^` from 0.204 to 0.198 ms; other rows are unchanged.
- A voice weighted by a signal costs a little less a frame on lanes: its setting's `timestamp`,
  `elapsed` and `pass` are filled once for the subjects that share them, not once a subject. A
  pointer glow over 10,000 subjects read by `pull` (`glow^`) takes 1.657 ms a frame against 1.708,
  and three signal-weighted voices over 10,000 (`signal`) 4.511 against 4.641 (keiei, medians of
  seven runs of 5,000 frames, each in its own process); other rows are within their spread.
- A role, and so a `mix.blend`, costs a further tenth less a frame on lanes where no other voice
  falls between its members in voice order: each subject's members are gathered and folded
  together, at the first member's turn, rather than gathered for every subject and folded in a
  second pass. Three voices in a role over 10,000 subjects (`role`) take 2.555 ms a frame against
  2.839, and a blend of three (`blend`) 2.841 against 3.055 (teitou, medians of nine runs of 5,000
  frames, each in its own process); three plain voices (`fn`) and three signal-weighted ones
  (`signal`) are unchanged.
- A role, and so a `mix.blend`, costs about a tenth less a frame on lanes, and allocates no more
  than its members would apart: a member's numbers reach the role without being boxed, 16 bytes
  each a channel a subject. Three voices in a role over 10,000 subjects (`role`) take 4.349 ms a
  frame against 4.810 and allocate 2.4 MB against 4.0, and a blend of three (`blend`) 4.633 against
  5.128 (keiei, medians of seven runs of 5,000 frames, each in its own process).
- `project` back under `history` reads a motion voice's subject as it showed. A subject retargeted
  and then faded out of the voice or dropped read back to before it left as though met afresh from
  `from`, and a retarget, push or `set` given a time earlier than the frame it was made in read back
  as in force before that frame. A seek already read both right. A read back no longer numbers a
  subject in the live patch either.
- A read ahead across many known events of a stateful mix costs a quarter to a third less a frame
  and allocates half as much: each stop hands a subject's record on to the next instead of copying
  it, and a voice starting many stops on asks only the copies that may hold a record for it.
  Reading 5 s ahead past the starts, fade-ins and ends of seven voices over 1,000 subjects (`far`)
  takes 15.1 ms a frame against 20.5 and allocates 25 MB against 53, and over 10,000 subjects 201
  ms against 305; seeking back over the calls that cued them and reading ahead to where the mix
  was (`redo`), 15.5 ms against 21.0 (teitou, medians of five alternated runs of 100 frames against
  `be0aaa4`). With 31 voices starting 150 ms apart, the record handed on reads 154 ms against 182,
  and looking past the copies 109 against 151 (against `03af146`).
- A voice stopped before its end is let go of when it stops. The mix's schedule kept an entry for
  the time each voice would next change, and one stopped early stayed in it, holding the voice,
  until that time came: 20,000 `patch` voices of 10⁹ ms replaced over 1,000 subjects held 47 MB of
  heap, and now 2.4 (keiei, one run each, `bench/leak.mjs`). A motion patch was never held, as it
  schedules no end.

## 0.14.0

### Added

- `set(subject, value, at?)` on `spring`, `glide`, `tween`, and a voice's handle puts a subject at a
  value and keeps its velocity: a spring or tween heads for its target from there, a glide coasts
  on. A seek plays it again, as it does a push.
- `@msb235/blits/fling`: `fling(element, motion, subject, opts)` drags a subject by pointer and
  flings it on release, and `track` reads a pointer's velocity from its samples with no listeners
  of its own. The package still builds without the DOM's types.
- `glide` takes `bounds: [min, max]`, per axis and optionally per subject: a coast that would stop
  past an edge springs back to it from where it crosses, on a critically damped spring of
  `stiffness` (default 170). A `set` past an edge stays there until the next push. `g.bounds(subject)`
  reads them, and `Patch.motion` reports the `stiffness` of a glide that has them.
- `fling` resists a drag past a glide's bounds, carrying the subject at most `give` (default 120)
  past an edge, and a press holds a subject springing back past one where it is.

### Fixed

- A voice cued with no `start` into a mix whose frame loop sleeps on `inert`, as `ticker` does,
  starts at the next sync. It started at the last one, so an effect cued after a pause had already
  played that far, and a short one was over before its first frame.
- A patch that names no host type can be cued and blended in a mix that declares one, so a patch
  library's patches type-check in a host-typed mix. `VoiceSpec.patch`, `BlendMember.patch`, and
  `blend`'s members take a patch keeping any state.
- A seek back keeps out a subject that had already left a voice at rest by then. After a fade with
  `at: 'rest'`, a seek to a moment where that subject was moving again put it back in the voice,
  playing.

## 0.13.0

### Breaking

- A mix's stock `band` is on at any weight above 0 and off at 0, where it was on above 0.6 and off
  below 0.4. A channel with no rest, such as `last()`, now shows its value through a whole fade in or
  out. Pass `band: { on: 0.6, off: 0.4 }` for the old behavior. `fold` follows the same default.

### Added

- A mix's `loci`: tags that act as loci, so a voice carrying one folds with the others carrying it,
  as if its `locus` named the tag.

### Fixed

- A seek with `state: 'keep'` that sends a subject back before its start now starts it afresh there.
  It kept the state it had stepped to, so what it showed, and how it played on from its start,
  depended on how often the host had read it, and a mix seek could put back the state from before.
- A mix sought back and then ahead to where it stood reads the same `now` on its next sync as one
  never sought. At some mix rates it read one rounding step off, and every later sync kept the error.
- Replacing voices costs less a frame: a crowd catches up only the rows marked stale, where it
  scanned every row, and a few retired voices are spliced out of the list. One subject leaving for
  good each frame and a new one coming (`turnover^`, 10,000 subjects) takes 0.286 ms a frame
  against 0.315, and one voice replaced in place each frame (`churn^`) 0.224 against 0.252 (teitou,
  medians of nine runs of 5,000 frames, each in its own process); steady voices are unchanged.

## 0.12.1

### Added

- `mix.close()`: takes a mix off the list debuggers read, for a host tearing it down, where it would
  otherwise stay listed until collected. It stops every debugger watching it, and frees a debugger's
  hold unless another listed mix shares its transport.

### Fixed

- An arc not yet started, cued late or under an owner yet to start, no longer shows its enter's
  first frame from the moment it is cued.

## 0.12.0

### Added

- `curve(easing)` and `Curve`: the function an easing stands for, from a CSS name, a `bezier`, a
  `steps` or a function, for a host shaping its own ramps with the curves patches use.
- `mix.arc(spec)`: an owner holding three parts that hand over in order on its clock, `enter`,
  `active` for the `hold` and `exit`, each a voice's spec or several layered, with a `blend`
  crossfading across each boundary. Its marks are its own: `in` as the enter ends, `coast` and
  `out` as the hold ends and the exit begins, `end` as the exit ends, where it leaves and `done`
  resolves. `hold: 'open'` holds until `release()` on its handle, which a seek replays; `fade`
  takes it out with no exit. An arc with a finite hold sits in a span. It is klieg's `fire` as a
  blits primitive, under the same part names. The schema page's "Arcs" says what each part does.
- A span child's `earliest` and `rank`. `earliest` is the soonest it may start, a time on the
  span's clock or an anchor; the fit never places it sooner, and the children after it are laid
  out from where it starts. One already past when it is cued places it there, partway through, so a
  span made afresh after a seek plays as it did. One whose anchor has no answer yet waits, with every child
  after it under `queue` or `stagger`, and the span fits again once the anchor answers. `rank` orders the
  children still to start, lower first, ties as cued. Together they replace astv's own change
  order, which sorts its changes by line and starts each no sooner than its orb lands.
- `watched()`: every mix on the page, for a debugger, in one registry that all copies of blits
  share. Each entry can:
  - `watch` what the host reads each frame
  - `read` a subject the host never probes, now or back in history, through `project`
  - `label` a subject
  - list its kit's `channels`, and the `name` and `tags` a voice was cued with
  - `hold` the mix's clock to pause, step and seek it, without writing to the tape, then `free`
    it
  
  A mix nobody watches runs the same code as before, and one a debugger has let go of runs as fast
  as one it never watched. `watched().history` gives history to mixes
  made later that name none. `MixOptions.labelOf` names subjects for it.

### Fixed

- Replacing a voice makes less garbage again: a one-subject tween voice retargeted as it is cued,
  while another leaves and its subject is dropped, allocates 11.4–11.7 KB, from 13.0–13.4
  (`bench/churnwho.mjs`, 5,000 voices, teitou, three passes a side). Frame time is unchanged.
- A voice over every subject that plays more than 60 frames costs less a frame: it now keeps a
  record for each subject, where it kept one for them all that every read had to point at its
  subject and back. Three `fn` voices over 1,000 subjects (`fn`) take 0.212 ms a frame against
  0.226, eight 0.468 against 0.526 (teitou, medians of nine alternated runs of 1,500 frames against
  `a77c5c9`). A voice cued and gone within a few frames still shares one record, which is what it
  was for.
- A crowd of `fn` voices writing arrays, one voice per subject, costs about a tenth less a frame
  where nothing else writes its channels: it runs off lanes, where its subjects are walked once
  instead of twice. A `fn` voice writing a vec for each of 10,000 subjects (`fns`) takes 1.348 ms
  a frame against 1.519 (msb-uai, medians of nine alternated runs of one build with lanes kept
  for it and not). So does a single `fn` voice over many subjects writing a vec, where no other
  voice writes it: weasel's animator written as one (`weaselfn`) takes 1.734 ms against 1.823,
  and one writing a position from each subject's own numbers (`tweenfn`) 1.163 against 1.410.
- A mix with lanes on whose voices all run off lanes costs a probe less bookkeeping: `tweenfn`
  takes 1.097 ms a frame against 1.172 and `weaselfn` 1.644 against 1.723 (msb-uai, medians of
  thirteen alternated runs of one build with the change switched on and off).
- A voice on a lane costs a call less a subject each frame: since 0.11.0 the check for a voice
  hiding past its end left its clock read out of line. A glow weighted by a signal over 10,000
  subjects (`glow`) takes 1.636 ms a frame against 1.696 (teitou, medians of fifteen alternated runs
  against `11a1471`).
- A mix keeping history costs about a fifth less a frame and allocates a third less: the copy of a
  record that falls out of the window is written over as the next one kept, only a motion voice
  works out how far back a read may still reach, and a stock `sum`, `mul` or `max` channel folds a
  voice's number without calling the channel. Three voices over 10,000 subjects with 5 s of history
  (`kept`) take 5.33 ms a frame against 6.56 and allocate 5.7 MB against 8.5; sought back and
  returned before every sync (`seek`), 5.90 ms against 6.76; at 1,000 subjects, 0.412 against
  0.500 and 0.540 against 0.598 (teitou, medians of nine alternated runs of 1,500 frames against
  `00ad148`, each in its own process).
- A `seek` back and a return to where the mix was cost about a third of what they did: a record put
  back takes up the state of the record the seek replaced instead of stepping again from its copy,
  is written over that record instead of copied anew, and the copy its next probe keeps is written
  over one the seek cut; subjects keep their numbers across the seek. Three voices over 10,000
  subjects with 5 s of history, sought 300 ms back and returned before every sync (`seek`), take
  9.83 ms a frame against 28.60, and allocate 8.6 MB a frame against 35.2; 1,000 subjects take 0.86
  ms against 1.88 (msb-uai, medians of nine alternated runs against `4374f34`, each in its own
  process). The same mix never sought (`kept`) reads 7.41 ms against 7.33 at 10,000 subjects and
  0.645 against 0.676 at 1,000. A `step` that reads `setting.weight`, `elapsed` or `pass` now shows,
  after a seek back and return, what a mix never sought shows. A seek no longer boxes its moment
  once per record it puts back: the `seek` row at 10,000 subjects allocates 7.9 MB a frame against
  8.8, and takes 10.44 ms against 9.88, inside its runs' spread (msb-uai, medians of nine
  alternated runs against `1077ab4`). A seek's relink takes each voice's record from the subject's
  old chain where its store can tell the record is still its own, instead of looking it up by
  subject: the `seek` row at 10,000 subjects takes 9.42 ms a frame against 9.95, and 1,000 subjects
  0.864 against 0.884 (msb-uai, medians of nine alternated runs against `c3fe7a8`).
- A mix sought back often no longer grows without bound: each voice kept a little for every seek
  back to a later moment than the last, and the records subjects left with after each seek, and
  let go of neither. Three voices sought back and returned every frame held 2.26 MB more after
  12,000 frames; they now hold what their live records need.
- A lane fill no longer boxes numbers it hands between its own calls, which it did for 3 to 5
  numbers a subject in some processes and none in others, by the order V8 happened to compile in.
  10k subjects under a `fn` voice and a signal-weighted glow over 200 of them, with 200 subjects
  leaving the glow and 200 entering each frame (bench/reach.mjs `part:200`), allocate 1.27 MB a
  frame against 1.89 and take 1.924 ms against 2.037 read by `probe`, and 1.255 against 1.405 by
  `pull`; with nothing moving by `pull`, 1.108 against 1.221 (keiei). `probed` allocates 1.02 MB a
  frame against 1.65. No steady row moves past its spread: `fn` 2.942 against 2.903, `fn^` 2.323
  against 2.390, `keys` 1.355 against 1.342 (msb-uai); `signal` reads 3.820 against 3.578, inside
  its spread but slower in each of three such comparisons. Medians of six alternated runs, each in
  its own process, `bench/ab.sh` against `main` at `4374f34`.

## 0.11.0

### Breaking

- A voice plays one pass unless told otherwise: `loop` defaults to `false`, where it defaulted to
  `true`. A `cue` that left `loop` out and relied on looping for good now needs `loop: true`. A
  patch with no duration, and a motion patch, have no passes and play as before.
- `Marked.mark` and an anchor's `mark` are a `MarkName`, one of a voice's five or a name it placed
  inside itself, where they were a `Mark`. Code that reads `mark` as one of the five, such as an
  exhaustive `switch`, needs a case for the rest.

### Added

- `marks` on a voice's, an owner's and a span's spec: named marks inside it beside its five, each
  at voice ms into a pass, `marks: { drop: 340 }`. An anchor names one as it names the five,
  `{ of: 'lead', mark: 'drop' }`; `marks` lists it, `book` books it under its name, and a read
  ahead stops at it. Each is reached once, on the first pass that reaches it from where the voice
  starts, while its clock runs forward and before it ends. A name of one of the five, and a time
  outside a pass, are refused at `cue`.
- `@msb235/blits/lean`: the package with a `mix` that leaves lanes out, for a host whose scenes
  are too small to need them. It gives the same poses, and a bundle of `mix`, `kit`, `sum` and
  `patch` is 44.5 kB gzipped against 59.9 from the main entry (esbuild, minified). `lanes: true`
  is refused there. Its engine is exported as `lean`.
- A read ahead after a seek back plays the calls the tape holds: `project(t)` past a recorded
  call threw, and now makes the call on its copies as a seek there makes it on the mix. It still
  throws for a `drop` of a subject a motion patch holds, and for a retarget or push made before
  its voice had met the subject. The tape moves forward and back while the read is made.
- `stepMs` on a voice's spec: the interval its `step` runs at, in place of the mix's. 0 steps it
  once a frame by the frame's gap.
- `share(by, i, n)`: member `i` of `n`'s share of a signal, as `mix.blend` weighs it, to weight a
  voice outside the blend as that member, such as one member played alone.
- `mix.blend` takes a `BlendMember`, `{ patch, name?, tags?, hits? }`, in place of a bare patch, so
  a member answers to its own name in an anchor and carries its own tags and hits. Bare patches
  take the spec's as before.
- A mix warns, once per patch and outside production, when the first delta a voice's `at` returns
  holds a key outside the patch's `writes`, naming the voice and the key. The mix still drops the
  key, as it always has; `checkPatch` in `@msb235/blits/testing` still finds one returned only on
  some subjects or phases.
- `hits` and `seek` on an owner's and a span's spec. A hit is an event at a time on the owner's
  clock, booked once while the owner plays, with its `score` and `tags`; a seek is where that clock
  starts, so an owner cued at a rate below 0 with a seek plays its children back from there.
- `seek({ frame })` and `project({ frame })`, on a mix and a transport, reach a frame by its
  number, which `mix.seq` and `transport.seq` read. Rate 0 can hold mix time still across several
  frames, and a seek or read by time lands on the last of them; by number it lands on any one
  history still holds.
- `catchUp: 'fresh'` on a voice's spec: a stateful subject first probed after its delay ran out
  starts stepping from that probe with fresh state, where the default, `exact`, steps it from its
  origin. The `stepMs` grid still counts from the origin, the fade-in is unchanged, and a handle
  `seek` still rebuilds from the voice's start. Its state depends on when the host first looked,
  so a read that meets such a subject late assesses it `held`.
- A read ahead stops at each known event between now and the time read: each call the tape holds,
  and each mark `marks` would list. A subject asked about is read at every stop, so a patch that
  steps takes one step per stretch and a signal that keeps state sees each boundary: a voice
  starting on the way meets its subject at its start, where it met it at the time read. `assess`
  says `exact` for a stateful signal a read ahead fed, where it said `stepped`. The stops are made
  only while a voice has a `step` or a signal weight; otherwise a read ahead crosses the gap in
  one go as before.

### Fixed

- A seek ahead, or a read ahead, to the mix time rate 0 is holding stays at the host's own time.
  It took the earliest host time the mix read that time at, behind calls already on the tape, so
  a later seek back cued a voice still playing a second time and the next probe never returned.
- `weightOf` on lanes reports the weight a voice over every subject gave a subject before a
  subject fade made it keep a record per subject, until the next read. It said 0, where the
  general path said the weight.
- A seek or read back to before a `drop` finds a subject's fade out of a voice as it stood: mid
  ramp, or faded out. It found the subject at full weight, and one faded out of a voice that had
  not met it stayed out even before the fade. A subject a motion's retarget brought back after a
  fade out is found faded out between the two.
- `rise` on a voice faded before its start leaves it `pending`, to start on time and follow its
  anchor again, as a seek back finds it. It went `live` at once and played from where its clock
  would have read 0, ahead of its start, so a seek back played on differently from playing
  straight through.
- A read back to the frame a `drop` was made in, before anything read the mix that frame, shows
  the subject met afresh, as the frame did. It showed the record the subject had before the drop,
  a slewed weight's state included, in `project(t)` and `project({ frame })`.
- `assess` after a seek back says `stepped` for a stateful signal the seek put back from a copy
  history kept and stepped on, where a read at the mix's own time said `exact`. It goes on saying
  so for that record as the mix plays on, since the state carries on from the step.
- A voice running back from past its end shows nothing until it reaches its passes, unless it
  freezes after, as a voice playing forward shows nothing before its start unless it freezes
  before. It showed its last frame: `rate: -1, seek: 600` on a 300 ms pass showed it for its
  first 300 ms, and so did a child its owner, turned back, had put past its end.
- An owner's `out` and `end` marks are known while it plays, at its last child's end, once every
  child's end is. They were fixed only when it left, so `marks` listed them only then and only
  under `history`, a booker took them a frame late, an anchor to an owner's end waited until it
  left, and without `history` they were never booked. Its `coast` stays listed once it has left,
  where it went with its last child.
- `pull` reads `undefined` at a position its list has gained. A list read as `[undefined]` and
  then as `[undefined, undefined]` threw, reading the new position as the subject it read there
  last time.
- A spring, glide or tween made by another copy of blits of the same release, loaded beside this
  one, runs as a motion on this copy's mix: on lanes, and retargeted, pushed and read through its
  handle, which refused it. It played through `at` off the lanes. Copies of different releases
  still keep apart.
- `mix.span` refuses a rate below 0. A span cued backward placed none of its children, which
  waited for good, and never left. Its handle's `rate` still turns one that plays.
- A voice whose patch has no duration books no hits while its clock runs back, as every other
  voice does. One cued backward booked each hit ahead of it.
- A fade set for a time after a voice's passes run out no longer begins in place of the voice
  ending, where one frame crossed both: `fade({ at })` on a voice with no `freeze` that ended
  before `at` played on, held at its last frame, until the fade finished.
- A seek forward to the time of a recorded call lands that frame once. It landed it again after
  the call, so a `rise` played there on a voice past its end began the voice's fade over.
- A voice cued with `seek`, or sought while pending, keeps its count of rebuilds with its
  controls when it starts. A seek back to after its start, then a handle `seek` played again
  before the subject was read, left the subject's state as it was rather than rebuilding it.
- A mix sought back time after time no longer steps a subject from the same copy of its state,
  further each time. A seek lets go of the copies made after the moment it sought, so a mix
  sought 300 ms back and to where it was before every frame stepped each subject from the copy
  before its first seek: 70 steps at the first frame and 1069 at the 300th, at `stepMs` 5. The
  copy a record is put back from now keeps its state stepped ahead to near the moment sought,
  and the next record put back from it steps on from there: 67 to 74 steps at every frame. It
  shows the same values. Under `maxDt`, without `stepMs`, or for a patch that `reads` a host
  field, a record steps from the copy as before.
- Replacing a voice makes less garbage. A one-subject tween voice retargeted as it is cued, while
  another leaves and its subject is dropped, allocates about 13 KB, from 21.5
  (`bench/churnwho.mjs`, 5,000 voices), and a `pull` keeps what it knows of a channel between
  calls, about 1.2 KB a call for four channels. Frame time is unchanged.
- A seek back, or a read back, places a subject whose start had moved while it waited where the
  move put it. A copy of a record kept while its `stagger` delay was running, on a voice with
  `freeze: 'before'`, holds the start as it was then; a rate, a ramp, a `seek` with
  `state: 'keep'`, an owner's rate or the mix's rate then moved that start, and a record put back
  from the copy to a moment past the old start kept the old one, so its `step` ran on from the
  wrong time. A seek lets go of the later copies, so a mix sought back before every frame showed
  it at every frame from then on; `project(t)` showed it for `t` up to one copy's interval past
  the move.
- A seek back to before a subject faded out of a voice finds the voice reaching it again, where
  the voice had not met the subject before the fade. The subject stayed out of the voice with
  `lanes: false`, and with lanes on for a voice naming its `subjects`; otherwise lanes brought it
  back, so the two paths read differently. A read back to before the fade, `project(t)`, left
  it out on both, and reaches it now.
- A seek or a read back into a subject's ramp out of a voice, `fade({ subject, over })`, finds
  the ramp once it has ended. The subject read at full weight there, and after a seek it stayed
  in the voice at full weight for good.
- `weightOf` reads 0 after a seek back until the subject is probed again. What a subject's last
  probe by then read is not kept, and it reported a weight from after the moment sought, or one
  older than its last probe for a voice on a lane, so the two paths read differently.
- A write to the handle of a voice waiting for its cue after a seek back changes nothing, and the
  tape does not record it. It put the voice on the mix's schedule, so the voice started at its
  start time outside the mix, folded in but missing from `voices()`, and it branched the tape,
  which left the voice's cue in the old future.
- Dropping a subject no longer costs time in step with how many subjects the mix holds. With a
  tween voice per subject, stopping one voice and dropping its subject cost 2.2 µs among 1,000
  subjects and 15.6 among 10,000; it costs 0.9 and 2.6 (`bench/restart.mjs`).
- The first `pull` after a voice naming a subject comes or goes, or a subject is dropped, no
  longer reads every subject's chain to find the ones that changed, and a retargeted tween copies
  its stretch without an iterator. The frame after 100 voices are replaced among 10,000 took
  about 2.1 ms and takes about 1.35.

## 0.10.0

### Breaking

- A booker is ended with `cancel()`, and `take` returns `{ cancel() }` to hear that its item moved
  or went away. Both were `stop`: `mix.book(...).stop()` and `{ stop() }`.

### Added

- A booked hit carries `subjects`: the ones its voice names with `subjects`, or undefined for a
  voice that names none. `BookedHit` and `BookOptions` take the subject type as a second
  parameter.
- `at(timestamp)` on a booker: where a host time falls on the outside clock, by the offset the
  booker keeps.
- `mix.timestamp`: the host's timestamp at the last sync.

## 0.9.0

### Breaking

- A stock `last()` channel in a locus takes its heaviest member's value, and the later cued of
  two as heavy. It stepped through its members in cue order, so three voices at weights 0.3,
  0.3, and 0.4 showed the second. Two members read as before.
- A placement whose `end` comes before its start is an instant: the voice starts and ends at its
  start, shows nothing, and warns once outside production. Its `end` mark was reported ahead of
  its `start`, so a voice anchored after it started before it did, and with a `fade.out` it
  showed a whole fade from its start. An `end` that leaves less room than `fade.out` now
  shortens the fade to finish when asked, where the fade ran its whole length past it, and an
  `out` before the start is reported at the start, where its fade always began.
- A `to` or `push` that brings back a subject faded out of its voice is made at the frame of
  the call, as one for a subject never faded is. It was made at the subject's next read, so how
  far the motion had got depended on when the host next probed the subject.
- A handle `seek` on a pending voice holds: the voice starts on time, already at the sought
  position, and one freezing before shows that frame while it waits. The seek was taken from
  the moment of the call, and lost outright when an anchor or the mix's rate moved the start.
- A rate of 0, a negative rate, or a ramp set on a pending voice applies from its start, as a
  rate above 0 always did. At rate 0 the voice starts on time and holds its first frame, where
  it stopped its clock short of its start for good and never showed.

- A voice playing backward ends where it starts. When its clock runs back to 0, `played`
  resolves and it leaves over `fade.out`, showing its first frame through the fade, or holds
  that frame where it freezes before; its `coast`, `out`, and `end` marks are there. A voice at
  a rate below 0 showed nothing once past its start and never left the mix. A stateful patch
  steps once more to the moment its subject reached its start.
- A voice cued at a rate below 0 with no `seek` starts at its end, where it started at 0 and
  was over at once.
- A fade in counts from no earlier than its voice's start. A subject whose delay had already run
  out when the voice started (a negative `stagger`, or a seek made in the frame of the cue)
  came in with its fade partway or done.

### Added

- `seek` on a cue: where in itself the voice starts, in voice ms.
- A voice with no end cued backward, a loop for good or a patch with no duration, plays from 0
  into the pass before, with `setting.pass` and `setting.elapsed` below 0. It runs on the
  general path.
- `handle.ramp` through 0 eases a voice into reverse, or out of it.
- `@msb235/blits-tone`, a package in `packages/tone` that drives Tone.js from a mix on the audio
  clock. Its own changelog has what it does.

### Fixed

- `project(mix.now)` reads what `probe` does. It landed what the next sync would, so after a
  handle `seek` past a voice's end it showed the voice gone while the mix still showed its last
  frame, and after a fade it placed a voice anchored on the faded one a frame early.
- A read back of a voice that was pending counts each subject's origin from the controls the
  voice had then, not from where a later seek, rate, or anchor has since put it.

- A seek back inside `history.ms` plays the host's calls again when the mix's rate is above 1.
  The tape was let go of by mix time while its calls are stamped in host time, so at rate 2 a call
  made 250 ms of host time before a seek back was already gone and never played again.
- A voice taken out with a time already older than history reaches, such as `fade({ at })` given
  a moment long past, comes back for a seek or a read back to before that call. It was forgotten
  at the next sync, so `seek` and `project` to the frame before the call found no voice.
- A `HistoryStore` is told of every seek back through `cut`, as its doc says. It was told only
  when the seek read records from the store, so a mark announced with a past `at`, paged at once,
  stayed in the store after a seek back to before it was announced.
- A `color(last())` channel on a lane switches off when its voice's weight falls to 0, as it does
  off lanes. A lane left it on, so a weight coming back inside the band (0.4 to 0.6 by default)
  showed the color where a mix with `lanes: false` showed none.

- A span's children play from where the one before each ended, not from the frame that noticed
  it. Each child leaving fitted the rest again from the sync's time, so the next started up to a
  frame late and the rest sped up to make room: 200 children of 10 ms in a 2000 ms span, fitted
  with none skipped at cue, had 199 skipped once synced every 16 ms. A read ahead never fitted
  again, so `project` showed a child retimed by `faster` up to a frame ahead of the mix.

- A voice whose owner runs backward leaves over its `fade.out` from where it reached its start,
  as one turned back by its own handle does. An owner run back to its start left at once and
  took every voice it held with it, so a child with a 100 ms `fade.out` vanished in one frame
  and listed no `coast`, `out`, or `end` mark. An owner at its start now stays for what it
  holds and leaves with its last child.

- `setting.dt` is the gap since the subject was last sampled for a patch with no `step`, and for
  a weight signal, as its doc says. It was the time since the subject's origin, growing every
  frame: a mix synced at 16, 48, and 64 handed such a patch 16, 48, and 64, and now hands it 16,
  32, and 16.

## 0.8.1

### Fixed

- A frame under `history` costs what it did in 0.7.1 again. 0.8.0 added two costs to every frame:
  a sync shifted the whole list of frames history can reach to let go of the oldest, 7,200 of
  them at 60 fps under the default 120 s; and an object a voice gave a channel with no `rest` to
  fold into, such as `last<Row>()`, was copied for every subject on every frame. The frames now
  leave from the front without a shift, and such a channel's pose holds the patch's own object, as
  in 0.7.1; an array is still copied. astv's motion bench on one machine, mean µs a frame over
  two runs, 0.7.1, 0.8.0, then this: one window landing 6 text changes of 5 rows, 19.6, 28.8,
  19.5; its busy stage, 354.6, 402.2, 340.7; 10 flights a second, 6.4, 8.0, 6.6.

## 0.8.0

### Breaking

- `handle.seek(elapsed)` rebuilds each subject's state for the new position: fresh from the
  patch's `state`, with what signals keep started over, and stepped from the voice's start to
  `elapsed` at the next probe, on the `stepMs` grid where there is one. It left state where it was,
  so a spring seeked back to 0 read about 111 where a fresh one reads 0. `seek(elapsed, { state:
  'keep' })` keeps the old behavior. The same holds for an owner's seek and its children.
- A `keys` channel given a `delayBy` waits, then travels in the time left, landing with the other
  channels at the end of the duration, as klieg's own `delayBy` does. It shifted the phase without
  compressing it, so a channel waiting 200 ms of 1000 stopped 80% of the way there.
- In a `locus`, each channel folds at the summed weight of the members that write it, not the whole
  locus's. A channel only one member writes fades with that member rather than holding at full
  weight until it snaps to rest.
- `cue` refuses a `loop` that is not `true`, `false` or a whole number of passes; `spring` refuses
  a stiffness or mass that is not positive, or a negative damping; `glide` refuses an `ms` that is
  not positive. Each played wrongly: a fractional loop jumped at its end, and a spring with no
  stiffness snapped to its target.
- `sync(NaN)` throws. It slipped past the check that the clock only goes forward.
- A voice refuses a rate that is not finite and a weight that is NaN, at `cue` and on its handle.
  Both were accepted. A negative voice rate still is.
- `{ steps, jump: 'start' }` reads `1/n` at 0, as CSS does. It read 0.
- A history store's contract changed. `cut` takes the `seq` of the frame a seek went back to, not
  a mix time, and every `Paged` record carries the `seq` it was made in; keep one record per key
  and `seq`, since rate 0 lets several frames share a mix time. The transport pages its announced
  marks, rate changes and frames too, as `mark`, `pace` and `frame` records with `mix: ''`, and a
  `left` record's `data` is now `[record, sync]`. A store written for 0.7 forgets the wrong records
  on a seek back.
- `vec(3, sum())` is typed `Channel<[number, number, number]>`, a tuple of the length it was given,
  so a kit over a tuple pose needs no cast. A length that is not a literal still gives
  `Channel<number[]>`. Types only: code that calls such a channel's `merge`, `scale` or `lerp`
  itself with a `number[]` annotates the channel as `Channel<number[]>`.
- `probe(subject, out)` writes into the array `out` already holds for a `vec` channel, or a `color`
  that averages in OKLab or runs on a lane, where that array is the channel's length. It put a new
  array there on every probe. A host that kept `out.position` from one probe and compared it with
  the next now holds the same array both times: copy what has to outlast the next probe. A probe
  with no `out` still makes its own arrays.
- The deprecated names are removed. A voice's or an owner's `hold` is `freeze`, as since 0.6.0. A
  patch's `period` is `duration`: a hand-made patch that set only `period` now has no duration.
  `hex()` is gone, and `hex({ space: 'srgb' })` with it: `last<number>({ lerp: mixHex })` is the
  same channel for a color kept as 0xrrggbb, and `color(last(), { lerp: 'oklch' })` with `toHex`
  at write is the one that also runs with `color()`'s coverage. Nothing blends red, green and blue
  each on its own any more; a host that wants that gives `last` a `lerp` of its own.

### Added

- `angle({ turn })`, a channel for a rotation about one axis: it adds as `sum` does, and `lerp` and
  a weight below 1 go the short way round, so 350 to 10 passes 0. `turn` is one full turn in the
  channel's unit, default 360. It runs on lanes.
- `quat()`, a channel for a rotation in space as a unit quaternion `[x, y, z, w]`: contributions
  compose in cue order, and `lerp` and a weight take the short arc. It runs on lanes, through its
  own `fold`.
- `Vec<N>`, the tuple of `N` numbers a `vec` channel holds.
- `fold(kit, deltas, weights?)` folds deltas into one pose by a kit's arithmetic with no mix and no
  clock: what a mix gives for voices contributing those deltas at those weights, every weight 1
  where none is given.
- `project(time)` reads an earlier time on a mix made without `history`, where how the mix stands
  now says what it showed then: every voice plays as it was cued and reads by its clock alone (no
  state, motion, anchor or owner, no write to its handle, no channel without a rest at a weight
  that moves), the mix's rate was never set, and `time` is no earlier than the last cue, `drop`,
  `touch`, `announce` or `rebase`, or the last frame a voice left in. Anywhere else it throws and
  says which of those it met, where it threw for any time behind the mix. A host that cued its
  voices once need not build a second mix to read an earlier frame.
- `handle.to`, `handle.push` and `handle.read` reach the `to`, `push` and `read` of the motion
  patch a voice plays, so a host holding only the handle need not keep the patch or cast it. `to`
  and `push` throw for a voice whose patch does not take them; `read` gives undefined.
- `mix.touch(subject?)` says that something a patch reads from outside the mix changed since the
  last sync, so the next probe calls the patch again where it would have answered with what it
  read this frame: for one subject, or for all. A host need not move the clock to show the change.
- `input(read)` makes a signal of the host's own that reads something outside the clock. The host
  calls its `touch()` after each change, and a voice weighted by it keeps its lane, where one
  weighted by a signal flagged `input` by hand never runs on one. `input(read, of)` marks a signal
  built on others, an input where any of them is. `level` is `input` over one number.

- `@msb235/blits/testing`, for a library writing patches: `setting()` makes a `Setting` to call a
  patch outside a mix, and `checkPatch(patch, { subject, kit })` lists what a mix cannot rely on.
- `handle.seek` answers how sure the state it leaves is, as a `Doubt`: `exact`, `stepped` or
  `held`. `SeekOptions` is exported.
- `wave(duration, { shape, cycles, phase, depth, kit })` swings each numeric channel `depth` names
  up to `depth` either side of its rest in `kit` (0 without one), as a sine, triangle, saw, or
  square, `cycles` times a pass. It is an `fn` patch that keeps its options on `patch.wave` for an
  engine that reads data; `waveAt` is the unit wave.
- A `keys` patch carries the options it was given as fields: `ease`, `easeBy`, `delayBy` and
  `lerpBy`, beside `keys` and `kit`. They were kept in a table keyed by the patch object, so a copy
  such as `{ ...p, duration: 2000 }` lost its easing; a copy now plays by the fields it carries,
  and may change one.
- `Channel.copy`, for a channel whose `rest` is an object the mix cannot copy itself, such as a class
  instance, and that has `fold`; `cue` refuses such a channel without one. The mix copies arrays,
  typed arrays and plain objects itself.
- `npm run test:general` runs the suite with lanes off, so every test checks the general path
  against the lanes.

### Fixed

- A handle `seek` made in the frame its voice was cued in put every subject's origin before the
  voice began, so the fade in read as over at once, and under a fade out a subject first probed
  after the seek read a weight the others did not. The origin is now the cue's frame, as it is for
  a seek in any later frame.
- A rate above 0 set on a voice still pending applies from the voice's start. It was taken from
  the moment it was set, so the voice's clock passed 0 before the start: the voice then began
  partway in, and a subject it froze before played, and stepped its state, while the voice was
  still pending.
- `fade({ at: 'rest' })` begun after a subject's probe in the same frame finds that subject at rest
  at its next probe, where it stayed in the voice until the frame after.
- Seeking back many times no longer throws `Maximum call stack size exceeded`. Every `seek` to an
  earlier time wrapped each voice's records in another layer, kept for the life of the mix, so a
  scrubbed mix grew with every seek and a subject not probed since was found through all of them:
  20,000 seeks overflowed the stack. A voice now keeps one store however often the mix seeks. Two
  seeks back with no probe between could also read a wrong pose, as two fuzzer programs did.
- An anchor cued after its target had left waited for good, and kept the mix from coming to rest,
  unless the mix's history still reached the target. A mix now keeps the marks of the first and last
  voice to leave under each name, tag and channel, and an anchor no voice the mix still knows answers
  reads those, placing its voice as it would have while the target was there. It holds that much and
  no more, however many voices leave.
- A channel whose `rest` is an object or a typed array had it handed to `fold` by reference, so it
  accumulated across frames and every subject's pose shared it.
- `fade()` during a fade-in made the weight rise before it fell: the fade-in kept climbing under
  the fade-out. It now stops where the fade-out begins.
- A seek put a voice's controls back without its rise ramp, so a seek to before a later `rise()`
  read the voice at 0.
- A `from: 'current'` retarget under an easing that jumps or leaves vertically at its start
  (`steps` with `jump: 'start'`, `bezier [0,1,0,1]`) threw the value hundreds of thousands out. Such
  an easing now takes no slope bend.
- A channel with no `rest` stayed switched on across a weight of 0, so a weight going 0.7, 0, 0.5
  found it on at 0.5.
- `slew` and `lag` step by no more than `maxDt`, as `step` does. After a long gap a slew finished
  at once.
- A `keys` patch reads a channel whose stops are all plain numbers, lerped straight across, by a
  search and lerp of its own, giving the same bits: `patch.at` over 10,000 four-stop tracks takes
  about 0.70 of the time it did.
- Two copies of blits loaded together, as a library pinning its own copy brings, read each other's
  patches and channels: a `keys` patch one copy made kept its easing on the other's mix, which read
  it linear, and the facts a stock channel carries for lanes are shared too.
- Under `history`, a read back to a frame in which the host changed a voice between the sync and
  the first probe shows the change in that frame, as the live probe did. It showed from the next
  frame.
- A subject's fade-in start and step origin came from its voice's rate and anchor as they stood at
  the subject's first probe, so a rate change, ramp or handle seek before then moved them and the
  numbers depended on when the host had looked. Every voice now keeps the clocks it ran on, and a
  subject's origin is when its voice's clock first read the subject's delay. A stateful subject met
  late steps from that origin, capped by `maxDt`, where it started stepping from first sight. A
  read ahead no longer loses a stateful voice whose anchored start falls inside it.
- A seek or read back was keyed on mix time, which rate 0, a backdated `fade({ at })` and several
  handle calls in one frame can all share, so it could restore the wrong moment or drop a voice
  whose fade was backdated. The transport now numbers its frames, history entries carry the frame
  they were made in, and a seek or read to mix time `t` lands on the last frame at or before `t`.
  The tape stamps calls by host time, so frames rate 0 holds at one mix time stay apart.
- A frame that passed both a voice's start and the `fade({ at })` set for it began the fade a frame
  late, so 16 ms and 32 ms frames disagreed.
- With a history store, the transport kept every announced mark, rate change and frame for good, and
  a long run slowed quadratically: 20,000 frames took 19.8 s, against 0.17 s now.
- Lanes and the general path disagreed in three places. A `level` set between two probes in one
  frame now reaches the next probe on lanes too; `inert` reads the same for a motion voice at weight
  0, which lanes kept awake until it landed; and `project` reads a subject faded out of a voice as
  out of it after a retarget or a `drop` brought it back, on both paths. A voice weighted by an input
  signal not built on `level`, or whose patch reads host fields, never runs on a lane, since a
  change to either between two probes would not reach it.
- A span that skipped several children at cue played the last of them in full on the next sync, and
  then reported none skipped.
- A pose read NaN for a voice still waiting on a `start` the host gave, once the voice was set to
  rate 0 while the mix's rate was 0. It reads as any voice before its start does.
- A frame allocates much less, which is most of what made the garbage collector run during one. A
  probe into `out` reuses its arrays, a motion voice off lanes reuses its last delta, and a fill
  no longer boxes a number per subject. `bench/frame.mjs`, 10,000 subjects probed into one `out`:
  three `keys` voices went from 1.8 MB a frame to 0.16 MB and take 0.81 of the time; a `tween`
  voice from 0.72 MB to 0.02 MB, 0.90 of the time; a `tween` voice with lanes off from 2.6 MB to
  0.32 MB, 0.82 of the time.
- Cueing a voice over every subject costs much less. A voice with no `subjects`, `target`,
  `stagger` or signal weight, whose patch keeps no state, kept a record for each subject probed;
  it keeps one for them all, and a read ahead copies that one. `bench/frame.mjs`, 10,000 subjects
  each under a `tween` voice of its own, with a voice over all of them replaced every frame: 9.3 MB
  a frame to 2.7 MB, in 0.74 of the time. A read 500 ms ahead of 1,000 subjects under three voices,
  made and probed every frame: 2.4 MB to 1.5 MB, in 0.80 of the time. A mix made with
  `lanes: false`, or with `history`, keeps a record for each subject as before.
- Under `history`, dropping subjects and reading them back each took time that grew with the square
  of how many had left: every drop went through every record its voice had kept, and so did every
  read back. 8,000 subjects dropped in one frame took 173 ms and take 7; reading them back took 180
  ms and takes 3 (`bench/drops.mjs`).

## 0.7.1

### Fixed

- Under `history`, a mix whose subjects come and go no longer slows as the voices that have left
  pile up. `drop` and a freed slot visit only the voices that left that can hold the subject,
  history lets go of them from the front of the list, and the tape is pruned a second at a time
  rather than every sync. A 200-subject roster replacing 4 subjects a frame climbed to about 1.2 ms
  a frame as 14,000 voices that had left built up; it now holds at about 0.065 ms.
- An anchor naming a score reads only the voices on that score, and only in the mixes on the
  transport that hold one; it reads each voice that has left once rather than every frame, and
  picks in one pass instead of sorting. astv's busy stage, whose rail waits on the latest `coast`
  of its motion score, takes about 0.45 ms a frame in astv's motion bench, against 4.3 ms on 0.7.0.
  With 200 mixes on scores of their own beside it, a frame's sync takes about 14 µs, against 21
  before the transport listed the mixes holding each score (Node, medians of six alternated runs).

## 0.7.0

### Breaking

- With lanes on, a stateless patch's `send` from `at` sends only for subjects probed this frame
  or in the last frame with a probe, where it sent for every subject the lane had met.
- A `keys` patch's stops are not read for a subject its voice gives no weight, as `at` already
  was not, unless the voice is fading to rest or is in a locus. A `lerp` or `lerpBy` that counted
  its calls no longer sees those frames. A `from: 'current'` voice still takes its base on its
  first read.
- `sync` throws for a timestamp earlier than the last sync's, short of a `rebase`. It used to take
  one and half work: stateless voices moved back while a stateful patch without `stepMs` was handed
  a negative `dt`. A host moving the mix calls `seek`.
- `project` takes mix time, not the host's timestamp. The two differ only on a mix with its own
  rate or one that was rebased, where `project(mix.now - 300)` reads 300 ms of mix time back.
- `Mix` has `seek`, `now` and `tape`, which an engine of its own has to provide.
- `Mix` has `span`, which an engine of its own has to provide.
- `Mark` has a fifth value, `coast`, so a `switch` over it that checks every case needs one more.
- `project` ahead of the mix after a `seek` back throws for a time past a call the tape will make
  again, which it used to leave out; a seek there makes it.
- An engine of its own is handed `MixOptions.transport` and `name`, and a `Mix` that can share a
  transport has to keep its clock there.
- `Mix` and `Transport` have `prepare`, which an engine of its own has to provide.

### Added

- `transport(opts)` makes one clock several mixes share, each over its own kit, by passing it as
  `MixOptions.transport` with a `name`. `sync`, `rebase`, `rate`, `ramp` and `seek` on the
  transport move every mix on it, and a mix's own throw. A query naming a `score` looks in every
  mix on the transport, so an anchor in one mix waits on a voice in another; one naming no score
  stays in its own mix. The transport has `announce` (on a named score), `marks`, `project(time)`
  with `.of(mix)`, `live`, `inert`, `onWake` and `drop(mix)`. One tape records every mix's calls
  and a seek replays them in the order they were made; under history a seek back before a `drop`
  puts the mix back. `Marked.mix` names the mix a mark came from, and voice ids are unique across a
  transport. A mix made alone has a transport of its own, so nothing changes for it.
- `fade({ at, over })` with `at` a mix time begins the fade exactly there: ahead, the voice plays
  untouched until then with its `out` and `end` fixed from the call, and `rise` before then takes it
  back with nothing changed; at or behind now, the fade began then and is partway. It wins over an
  anchored `out`.
- A voice **coasts** when its last pass ends, for its latest-staggered subject: the moment
  `played` resolves true. `coast` is a mark like the other four, listed by `marks`, booked by
  `book`, read ahead by `project`, and waited on with `{ of, mark: 'coast' }`. It falls with `out`
  on a voice that does not freeze, and where a frozen voice starts showing its last frame, which
  has no `out` until it is faded. An owner coasts with its last child, a span where its fit ends. A
  voice that loops for good, or fades before its last pass ends, never coasts.
- `color()`, a channel holding color as OKLab `[L, a, b, coverage]` with its merge rule as a
  parameter. `color()` averages: voices stack as a premultiplied sum, so it runs on lanes, and the
  pose carries the summed weight as coverage. `color(last())` replaces. `{ lerp: 'oklch' }`
  interpolates round the hue instead of across OKLab, off lanes. `oklab(0xrrggbb)` makes a value;
  `toHex(pose, under)` lays a pose over the subject's own color and `css(pose)` writes an
  `oklab()` string with the coverage as alpha. `color(last())` runs on lanes too, the last voice
  past the band winning, unless a voice writing it is a motion, sits in a locus or names one
  subject. `hex` still works, but it is deprecated for
  `color(last(), { lerp: 'oklch' })`, which replaces and interpolates as it does, and a later
  release removes it.
- `mix.span(spec)` cues an owner that lays out the voices it holds in an `order` (`queue`,
  `stagger`, `together`) and fits them into its `duration`, again whenever one joins or leaves.
  Each child says how it may give way with `faster`, `slower`, `overlap`, `ballast` and `priority`. The
  span first retimes its children by one factor toward the budget, faster where they run past it
  and slower where they leave room, each as far as its hints allow; then its `fit` decides the
  rest: `condense`, `shed`, `conclude` and `overrun` are exported, `pipe` runs several in turn,
  and `lax` is every one with `overrun` last.
  Where nothing fits, `spill: 'instant'` jumps the weaker children to their end at once and
  `'overrun'` lets the span run long. A span with a budget stays until it has passed, so late
  children can join, and `handle.result` says how the last fit came out.
- `ticker().wake()` asks for a frame. A mix changed before `stop` and not synced since fires
  `onWake` no more, so nothing else starts the loop again; `add` asks for a frame too, as it
  always did, now documented.
- An anchor can wait on several: `{ all: [...] }` answers the latest of them and `{ any: [...] }`
  the earliest, and both nest.
- `handle.rise({ over })` turns a fade out around: the voice climbs back from where its fade had
  got to, up the same curve, and plays on as if never faded, so a host can take back a leave
  without the jump a fresh fade in from 0 makes. It is recorded, so history and `seek` replay it.
  A fade waiting for rest is taken back at once; a voice not fading is left as it is.
- `mix.seek(time)` moves the live mix to a mix time and plays on from there, under `history` with
  a `tape`. `history.tape` takes weasel-history's `createHistory` (`@weasel-js/history`), or
  anything of the `Tape` shape, and the mix records every call the host makes on it, its handles
  and its spring and glide patches. Back, the mix restores itself as it stood at the end of that
  frame: voices that left since return on the handles the host holds, with `done` and `played`
  starting over, and voices cued since wait `pending` on theirs. Forward, by a sync or a later
  seek, the recorded calls play again at the mix times they were made. A call made while recorded
  calls lie ahead starts a branch, and the tape keeps the old future: `mix.tape.branches()` lists
  them and `switchBranch` picks one. State steps once from the nearest copy history kept, exact
  under `stepMs`. Playing past a time again sends its events and books its marks and hits again.
  The host keeps passing its own clock.
- `mix.now` reads the mix clock, which `seek` and `project` take.
- `history.store` pages out what `history.ms` would drop, as plain data, so `ms` bounds memory
  rather than how far back a seek reaches. `store.page` takes records leaving memory,
  `store.load(t)` gives back what a restore to `t` needs, and `store.cut(t)` forgets what a seek
  back left behind. `transport.prepare(t)` (and `mix.prepare` for a mix alone) loads before a seek
  or read past memory; without it, it throws `HistoryMiss` before anything moves. Object subjects
  need `MixOptions.keyOf`, a patch with `state` or `step` needs `pack` and `unpack` (which `patch`
  now takes), and every mix on a transport with a store needs a unique `name`. A voice cued with
  `as: { kind, data }` leaves memory once it has left and history no longer reaches its end, and
  `history.revive` builds its spec again when a seek needs it, behind the handle the host holds.
  With a store, blits never prunes the tape; the host bounds it. Without one, nothing changes.

### Fixed

- A lane fills only the subjects probed this frame or in the last frame with a probe, not every
  subject it has met; one probed in neither takes the general path if it is probed before the next
  fill. Three `keys` voices over 10k subjects, every subject probed once and then 40% each frame
  (`view`), take 0.561 ms a frame against 0.878. No other row moves past its run-to-run spread:
  `signal` and `named` at 10k read 1.06 and 1.09 here and 0.96 and 0.91 in a run against the
  build before (teitou, medians of six alternated runs, each in its own process).
- A second `seek` or `project` back no longer reaches into time the first one's history had
  already let go of, where it read wrong values: after seeking back to 1600 under `ms: 500` from
  2000, a seek to 1200 read 0 where the mix had shown 90. It throws as a read older than history
  does.
- Under `history`, a subject faded out of a voice or dropped after the moment a `seek` or a
  `project` reads back to comes back with the record it had, and with a motion patch's state for
  it. It used to come back as never seen, its state started afresh.
- `project` across a `rebase` reads the moment the host saw: it converted a host timestamp with
  the offset in force now, so a 1000 ms rise synced at 0 and 200, rebased and synced at 10200 read
  0 at 200, where the host had seen 20. Taking mix time, it reads 20.

- A probe and `atRest` no longer allocate on the heap to find a subject's voices. Each passed the
  mix's clock, a fractional number, to a function too large for V8 to inline, which stores such a
  number on the heap to pass it; and the function that links a subject's voices made a closure
  context on every call, though only relinking uses one. Collections over 5000 frames of 10k
  subjects fall from 666 to 375 with a probe and `atRest` of each (`probed`), 279 to 121 with
  `atRest` alone (`rest`), 428 to 285 with a voice per subject (`named`), and 741 to 524 with three
  `fn` voices over every subject (`fn`). A frame takes 0.857 ms against 0.885 for `rest`, 1.263
  against 1.325 for `named`, and 2.074 against 2.156 for `fn`; `probed`, at 1.507 against 1.504,
  and the rows read by `pull` are unchanged (teitou, medians of twelve alternated runs).
- A fill no longer stamps every subject: the lanes keep which fill ran a lane, and a subject is
  stamped only when it is left to the general path. A spring is solved by a function per kind of
  spring, small enough for V8 to inline where it samples, where one function over all four left
  spring fills running at one of two speeds. At 10k subjects, a frame takes 0.438 ms against 0.473
  with a spring voice read by `pull` (`spring^`), 0.411 against 0.463 with a spring voice per
  subject (`springs^`), 0.937 against 0.996 and 0.884 against 0.935 for the same by `probe`,
  0.306 against 0.319 with one subject replaced each frame (`turnover^`), 0.226 against 0.233 with
  one voice replaced each frame (`churn^`), and 0.167 against 0.170 with a tween voice per subject
  (`tweens^`); a probe and `atRest` of every subject (`probed`) is unchanged, 1.497 against 1.504
  (teitou, medians of eight alternated runs, twelve for `probed`).

## 0.6.0

### Breaking

- A voice's `hold` is `freeze`, SMIL's name for it, and a voice frozen after its passes is in state
  `'frozen'`, not `'held'`: a host comparing `handle.state` to `'held'` must compare to `'frozen'`.
  `hold` is still taken on a voice and an owner where `freeze` is not set, but it is deprecated and
  a later release removes it; where both are set, `freeze` wins. `assess` still says `'held'` for a
  channel whose input is not known, which is another thing.

### Added

- `ticker()`, one frame loop for any number of mixes: `add(mix)` syncs it every frame, `after(fn)`
  runs once the mixes have synced, and `hold()` keeps the loop awake. It runs on animation frames, or on a
  timer where there are none, as in a worker or Node, or with `grain: 'timer'`; `fps` caps the rate on
  a grid, so a 60 Hz display capped at 30 runs every other frame. It sleeps while every mix is
  `inert` and wakes on a mix's `onWake`. A mix or callback that throws stops neither the loop nor the
  others; the error is thrown again on a microtask.
- `mix.onWake(fn)`: called when a host call makes the mix need frames again after a sync — a cue,
  a fade, a rate, a seek, a `drop`, a motion retargeted — once until the next sync, and never
  during one. A host's loop sleeping on `inert` wakes on it instead of on every path that cues.

### Fixed

- `slew` and `lag` given `from` start a subject on their input when `dt` is infinite, as under
  reduced motion, rather than showing `from` for its first frame and snapping on the next.

## 0.5.0

### Breaking

- A patch is not asked for a subject its voice gives no weight: `at` is skipped at weight 0, unless
  the voice is fading to rest, while `step` still runs. A blend over 8 stops now runs the 2 around
  its signal per subject rather than all 8. A patch that counted its calls or sent events from `at`
  at weight 0 no longer sees those frames.
- A patch's length is `duration`, not `period`: a pass is one run through a patch whether or not
  it loops, and only a looping voice has a period. `period` is still set on every patch `patch`,
  `keys`, `spring`, `glide` and `tween` build, and a patch that sets only `period` still plays,
  but it is deprecated and a later release removes it.

- A spring, glide or tween's `to`, `push`, `read` and `at` are methods of its class, so call them on
  the patch, as `glide.to(id, 1)`: one taken off it, as `const { to } = glide`, has no patch to act
  on. Its `motion` is a getter on the class rather than its own property.
- `mix.blend` reads its signal once per subject per frame, with the first member's setting, and
  every member takes its share of that one reading; it read it once per member. A host counting
  calls sees a third as many from a three-member blend, and a signal reading `setting.elapsed` or
  `setting.pass` sees the first member's even where a member was sought or retimed on its own. A
  signal keeping state, as `slew`, `lag` and `gate` do, keeps one state per subject for the whole
  blend, which carries on when the member that made it leaves; each member kept its own, and those
  could part ways where members left the lanes in different frames.
- `keys` copies each stop's array when it is made, so editing an array after passing it to `keys`
  changes nothing; it showed on the general path and on a lane, and a crowd row now keeps its own
  copy of the numbers. Make a new patch to change its stops.

- A spring, glide or tween refuses a value of the wrong kind for its channel: an array on a channel
  holding a number, or a number on one holding an array. A value every subject shares is refused at
  `cue`, and one given per subject on that subject's first sample. A one-element array on a number
  channel used to play as its number, through a fold about 5× slower (1.2 ms a frame at 10k subjects
  against 0.24, on teitou); a number on an array channel played as the channel's rest.

- `atRest` after a probe of the subject in the same frame answers for the pose that probe gave,
  rather than folding the subject again: a weight reading host input that moved between the two no
  longer changes the answer. With lanes off, a probe then `atRest` of 10k subjects under two voices
  (`probed-`) takes 2.64–2.71 ms a frame against 3.80–3.87 (teitou, three alternated runs); a mix
  that never asks `atRest` reads as before.

### Added

- A mix's host has a type: `mix<I, O, H>` types its `host` option, and every patch, signal and
  setting it plays reads `setting.host` as `H`, without a cast. `Setting`, `Patch`, `PatchOptions`,
  `Signal`, `VoiceSpec`, `MixOptions` and `Mix` take `H` as their last type parameter, `unknown` by
  default, and the stock signals carry it through.
- `slew` and `lag` take `from`: where a subject starts the first time they see it, in place of on
  their input, so a follower can climb from rest.
- `mix.voices(tag?)`: a handle on every voice still in the mix, pending, live, held or fading, in
  cue order, or only those whose `tags` carry `tag`. A host no longer has to keep every handle `cue`
  returned to know what is playing. Each handle listed is the one `cue` returned for that voice, so
  it compares `===` with it.
- A rate for the whole mix, `mix.rate` and `mix.ramp(rate, over)`, shaped like a handle's and
  multiplied into every voice's; 0 pauses the mix. It runs mix time, so everything a voice owns
  slows with it: its clock, its fades, `stagger`, an anchor's `by`, `stepMs` and every `dt`. A
  timestamp the host gives or reads stays on the host's clock: a `start`, an anchor given as a
  number, an announced mark, `marks` and `project`. A paused mix with nothing left to land is
  `inert`, and `history` keeps every rate change, so `project` reads back through them as it does
  through a handle's. A mix whose rate is never set reads the same bits as before, at the same
  cost: every row timed (`fn`, `keys`, `named`, `spring`, `tweens^`, `churn^`, `ahead`, `back`)
  overlaps `9015b0b`'s range over three to five alternated runs on studio.
- Booking ahead against an outside clock, for a host that schedules on one: sound on an
  `AudioContext`, MIDI sent with a timestamp, a video loaded before the voice that shows it.
  `mix.book({ clock, ahead, late, take, tag?, score? })` hands `take` every mark `marks` lists and
  every hit, `ahead` ms before it comes, with its time on that clock. A hit is a new `VoiceSpec`
  field, `hits: [{ at, event }]`: events at times on the voice's clock, once per pass, for the
  voice rather than per subject. A booking whose time moves by more than 1 ms or that goes away (a
  seek, a rate on the voice or the mix, a fade, a `rebase`, an anchor's target moving, the voice
  leaving) has the `stop` that `take` returned called and is booked again; an item first seen past
  is taken at once with `lateBy`, up to `late`. `book` returns a `stop()`. `project` books nothing.
  A mix with no booker costs what it did: every row timed (`fn`, `keys`, `signal`, `blend`,
  `named`, `spring`, `tweens`, `churn`, `weasel`, `sparse`) overlaps `c6de97e`'s range over three
  alternated runs on msb-uai, each row in a process of its own.
- Owners, for placing, timing and fading voices as one: `mix.owns(spec)` cues a voice with no
  patch, and a voice cued with `owner: handle` plays under it. A child's `start` and anchors count
  on the owner's clock, in ms from its start, and a bare name in its anchors means a sibling. The
  owner's `rate`, `ramp` and `seek` move every child's clock with its own, leaving their state where
  it is; its `weight`, a number or a signal, and its `fade` multiply into each child's weight per
  subject; a child with no `hold` takes the owner's. The owner is `played` once every child has
  finished its passes and leaves with its last child, and its fade ending takes them all. Owners
  nest, `handle.owner` names a child's owner, and `marks`, hits, `history` and `project` all read
  through the chain of owner clocks. An owner refuses `loop`. A mix with no owner costs what it
  did: every row timed (`fn`, `keys`, `signal`, `blend`, `named`, `spring`, `tweens^`, `churn^`,
  `weasel^`, `swap`, `sparse`) overlaps `995cd97`'s range over four alternated runs on teitou, each
  row in a process of its own.

### Fixed

- `pull` queues the subjects it reads from the lanes as runs, a first subject and a count, rather
  than one by one, and writes each run into its arrays as a block. Its loop over the subjects no
  longer shares a function with its tail: compiled while the first long list was read, `pull`
  deoptimized at its tail on every frame a voice came or went. At 10k subjects, a frame takes
  0.167–0.180 ms against 0.228–0.235 with a tween voice per subject (`tweens^`), 0.218–0.227
  against 0.269–0.278 over one voice (`weasel^`), 0.218–0.234 against 0.291–0.307 with one voice
  replaced each frame (`churn^`), and 0.308–0.314 against 0.330–0.344 with one subject replaced
  each frame (`turnover^`) (teitou, eight alternated runs).

- A fill samples a tween on a lane or in a crowd and folds it in one loop, calling its closed form
  and the channel's fold directly, and keeps no copy of the sample: one is worked out again from
  the tween's stretch when a probe later in the frame needs it. The steady frame no longer
  allocates 16 B a subject (8 B over one voice). At 10k subjects read by `pull`, a frame takes
  0.225–0.234 ms against 0.321–0.327 with a tween voice per subject (`tweens^`), 0.269–0.280
  against 0.350–0.357 with one voice over all of them (`weasel^`), 0.295–0.308 against
  0.373–0.404 with one voice replaced each frame (`churn^`), and 0.324–0.337 against 0.397–0.468
  with one subject replaced each frame (`turnover^`) (teitou, eight alternated runs).

- A voice retiring no longer has the mix read every voice it holds to take it out of the list: up
  to 8 a frame are found by their id. At 10k voices with one leaving each frame (`turnover^`), a
  frame takes 0.407–0.416 ms against 0.427–0.436 (teitou, three alternated runs).

- A subject meeting a voice over every subject on a lane does less to meet it. A lane finds a
  subject's place by its number in an array rather than a Map, the voice's record comes from the
  chain the probe just linked rather than a second lookup, the voices naming the subject are looked
  up only when one has started on it since, and the subjects that fold the voice on the general path
  this frame share one list of it rather than a copy each in a Map. With 10k tween voices of one
  subject each and a voice over all of them replaced every frame (`swap`), a frame takes
  4.66–5.13 ms on teitou, from 6.22–6.43.
- A voice over every subject coming, starting or going relinks each subject's chain by that voice
  alone, taking it off or putting it on at its place in voice order, where every chain was linked
  afresh through every voice reaching the subject. The same `swap` frame takes 4.24–4.47 ms on
  teitou, from 4.81–4.93; a voice per subject (`named`) is unchanged.
- A subject owing the same voices as the one before it in a frame takes that answer rather than
  working out again whether it may fold them after the lanes, and a retired voice leaving its lane
  writes no weights back to its records, which nothing reads once it is done. The same `swap`
  frame takes 3.55–3.70 ms on teitou, from 3.77–4.09.
- A projection that retires a copy of a motion voice leaves the live patch asking the live voice
  for its time. The copy carried the voice's hooks, and retiring it cut the patch off from the
  mix: an untimed `to` or `push` after such a projection took its time from the subject's next read
  rather than the latest frame. A motion patch now asks its mix by voice id, where each voice made
  a weak reference and two closures of its own: a one-subject tween voice holds about 250 B less
  (`bench/heapwho.mjs 5000 tweens` 3747 B from 4004, `weasel` 3448 from 3704).
- A spring, glide or tween playing one object subject finds its number for it through the weak
  reference it numbered it by, rather than a WeakMap of its own: a one-subject tween voice over an
  object holds 3610 B, from 3747 (`bench/heapwho.mjs 5000 tweens`). Starting them takes no less
  time.
- A spring, glide or tween makes its buffer when it numbers its first subject, rather than one for
  its law when it is made and another then, and works out a still start without asking `to` again:
  making and cueing 10k one-subject tween voices takes 2.5–2.8 ms on teitou, from 5.1–6.8, and
  their first frame 15.7–16.9 ms, from 19.0–21.1 (`bench/start.mjs`).
- A voice over every subject keeps the subjects its `target` turned away as a bit by the number
  lanes give each, where it kept a map entry for each: memory no longer grows with voices times
  subjects. 1000 voices each picking one of 1000 subjects by `target` hold 4.6 KB a voice after
  their first frame, from 37.1, and over 3000 subjects 4.2 KB, from 135; that first frame takes
  35–38 ms on teitou, from 72–79, and later frames are unchanged (`bench/memory.mjs`, row `own`).
  With `lanes: false` the answers are kept in a map as before.
- A crowd's `keys` rows read their stops from one array the crowd keeps, copied as each row
  joins, rather than through each row's voice, tracks and stop arrays: 10k `keys` voices of one
  subject each read by `pull` take 0.34–0.36 ms a frame on teitou, from 0.66–1.02, and by probe
  0.81–0.83, from 1.00–1.37. A row whose stops are not plain numbers on its channel's axes reads
  them as before.
- A `keys` patch keeps its stops' phases in a plain array made with it, and those of the stops after
  phase 0 only once a `from: 'current'` voice first reads them, where it made a typed array of
  each as it was built: making and cueing 10k one-subject `keys` voices takes 10.9–11.9 ms on
  teitou, from 13.9–14.8, with their first frame and later frames unchanged.
- A projection copies each voice into an object V8 keeps in fast mode, where the copy was a
  dictionary that every read of it looked up by name: a projection made and probed every frame
  takes 0.57–0.58 ms ahead and 0.74–0.87 back on teitou, from 0.81–0.84 and 0.95–1.09 (`ahead` and
  `back`, 1000 subjects under three voices, four alternated runs).
- A pose never holds a patch's own array. Where a channel's `merge` returned its second argument,
  as `last()` does, the mix put that array into the pose as it was: with two voices on a keyed
  array channel, a host editing its pose edited the stop, and every later frame read the edit. The
  mix now copies such a value, into the array the pose already holds where one fits.
- A voice holds less while it plays. A store keeps its first id inline rather than in a Map, a
  voice's small arrays are sized to what they hold, `setting.keep` is made the first time a patch
  reads it, and a spring, glide or tween keeps its methods on its class rather than in closures of
  its own: a one-subject tween voice keyed by a number, cued and retargeted as weasel's animator
  does, holds 3.7 KB, from 5.3
  (`bench/heapwho.mjs 5000 weasel`, which breaks a voice's bytes down by the field that holds them).
- A crowd voice that starts or begins fading in the frame the lanes are qualified again plays on
  them. A qualify that kept the crowds as they stood, as when a voice over every subject leaves,
  dropped the news, and the row stayed silent: a voice starting at 50 ms on one subject read nothing
  on the lanes while one over every subject faded out then.
- A crowd voice that starts or begins fading in the same frame as a voice whose change needs the
  lanes qualified again plays on them. Taking the frame's changes one at a time stopped at the
  first that needs a qualify, such as a locus member off the lanes starting, and the qualify that
  followed never heard of the rest: a voice on one subject starting at 50 ms beside a glide in a
  locus starting then read nothing on the lanes for good.
- A paused mix asks a weight signal again at each sync, on lanes and for a blend, as the general
  path already asked a plain voice's. A sync that moved host time while the mix clock stood still
  was not a new frame: a laned voice kept the weight its lanes were last filled with, and a blend
  the reading it took before, so a signal the host set while paused, such as a `level`, changed
  nothing until the mix ran again. A paused mix on lanes now fills them each frame, as a running
  one does.
- A subject numbered by a mix, or by a motion patch, is let go once collected even when it was the
  first object numbered and was collected before a second came. Its number, its lane positions and
  its motion state were held for good.
- A crowd copies its rows' motion stretches as a fill begins, rather than in the loop that reads
  every row. Once voices had faded, V8 spent that loop's inlining on the copy and stopped inlining
  each row's ease, and every mix in the process stayed slower afterwards. With 10k tween voices of
  one subject each read by `pull`, a frame takes 0.24 ms on teitou after every voice has been
  replaced once, from 0.31, and 0.40 ms with one replaced each frame (`churn^`), from 0.44.
- A crowd compacts its rows once a quarter of them are empty, rather than half: one replacing a
  voice a frame carried as many empty rows as live ones, all walked every fill. The same 10k voices
  replaced once each take 0.31 ms a frame on teitou, from 0.33 (`bench/scatter.mjs replaced`).
- A voice weighted by a signal on a lane is weighed under the fade its lane already worked out,
  where the general path's weighing worked the fade out again for every subject; a laned `fn` call
  in a mix keeping no history no longer asks the mix for its horizon. On teitou three signal voices
  over 10k subjects take about 0.91 of the time they did, three plain `fn` voices 0.91 and a blend
  of three 0.95.
- A voice's handle is one object of a class, where each `cue` made a dozen closures: cueing 10k
  tween voices of one subject each takes 7.7–9.7 ms on teitou, from 13.5–15.3, and 10k `fn` voices
  2.8–3.1 ms, from 4.8–7.1.
- A voice naming its subjects keeps them in a list, with a set only past eight, and a motion patch
  numbering one subject makes no `FinalizationRegistry` until it numbers a second: a tween voice of
  one subject holds about 5.3 KB, from 5.6 (`bench/heapby.mjs`).
- A voice over every subject coming, starting or going among a crowd no longer qualifies every
  voice again, and a probe meeting it folds it onto the lanes' values where it comes after every
  other laned voice, rather than reading the general path for the frame: with 10k tween voices of
  one subject each and a voice over all of them replaced every frame (`swap`), a frame takes
  6.0–6.1 ms on teitou, from 12.2–12.5. A qualify that would rebuild the crowds and laned channels
  unchanged keeps them as they stand.
- `atRest` answers from the lanes' values for a subject every voice of which is laned, rather than
  folding a pose to compare: asked of 10k subjects under two voices, a frame takes 0.94–1.07 ms on
  teitou, from 1.41–1.43 (`rest`).
- A subject fading out of a voice with `handle.fade({ subject })` gets the same weight on a lane
  as on the general path. A lane held the voice's weight to 1 before multiplying in the subject's
  ramp, where the general path holds the product: a voice at weight 1.6 halfway out of a subject
  read 0.5 of its delta on a lane and 0.8 elsewhere. Below weight 1 the two differed only in the
  last bit.
- A voice weighted by a signal runs on lanes, weighed by the general path's own arithmetic, where
  it always took the general path; a signal that keeps state through `setting.keep` takes its voice
  off lanes from the first call, as a patch that keeps state does. Three such voices over 10k
  subjects take 0.79 of the time they did on teitou. A signal holding state of its own outside
  `setting.keep` is now called for every subject the mix has met, probed or not, as a stateless
  patch on a lane already is.
- `atRest` reads a voice's weight as the probe it repeats did, holds and stagger delay included.
  It handed a weight signal the voice's time before its holds and the subject's delay, so
  `weightOf` changed after it, and a channel with no rest could switch on or off and stay so.
- A locus whose members are all `keys` or stateless `fn` voices runs on lanes, so `mix.blend` over
  such patches does: each subject's members are gathered as the general path's locus fold gathers
  them and folded in at its first member's place. A motion member keeps the whole locus on the
  general path. On teitou three voices in a locus over 10k subjects take 0.72 of the time they
  did, and a blend of three weighted by a signal 0.84.
- A voice in a locus folds only the channels its patch writes, as a voice outside one does; a
  delta's other keys were folded too.
- A `keys` or stateless `fn` voice naming one subject and writing several channels joins a crowd,
  as one writing a single channel does, where it took the general path. On teitou 10k such voices
  read by probe take 0.79 of the time they did and 1k take 0.65; 100 take about 1.1.
- A crowd's `keys` rows fold their stops straight into the lanes, through the same segment search
  `readKeys` makes, rather than through a delta per row: 10k `keys` voices of one subject each
  take 0.74 of the time they did read by `pull` and 0.85 by probe on teitou.
- A crowd more than half empty rows slides its rows down in place, where the mix qualified every
  voice again: with one of 10k tween voices replaced each frame, the worst of 12,000 frames fell
  from about 9 ms to 3 on teitou.
- A fold with a locus in play allocates nothing per subject: 10k subjects under three voices in a
  locus take 0.83 of the time they did on teitou, with a third of the collections.
- A read back copies records holding plain data directly, not through `structuredClone`: a
  projection made and probed every frame over 1k subjects and three voices takes 0.61 of the time
  ahead and 0.81 back.
- A spring works out its time terms once for the subjects released together: one spring voice over
  10k subjects read by `pull` takes about 0.89 of the time, and a spring voice per subject 0.86.
- A voice shares one record among the subjects it does not reach, where it kept a full one for
  each subject it was asked about. 1000 voices each picking one subject by `target` held 269 MB
  after their first frame and now 37 MB; that first frame takes 77 ms on teitou, from 123, and
  each later frame 0.86 of the time.
- A voice and its records make their maps, arrays and promises on first use, and a subject's
  number needs no token object. A voice of one subject holds 2.5 KB after its first frame as a
  `fn` (3.4 KB before) and 5.2 KB as a tween (7.3 KB). On teitou cueing 10k tween voices of one
  subject each takes about 18 ms, from 26, and reading their first frame about 31, from 39.
  `setting.keep` is now one function per voice that writes to the record being called for, so one
  kept and called after its call, which `Setting` never allowed, no longer reaches the record it
  came with.

## 0.4.0

### Breaking

- A tween's `MotionSpec` reads `ms: undefined` where its `ms` is a function of the subject.
- `Handle.state` can read `'held'`. Only a voice cued with `hold` reaches it, so nothing changes at
  run time for one cued without, but a `switch` over every state no longer covers them all.

### Added

- `mix.inert` is true when another frame would change no pose, so a host's loop may sleep while
  `live` is still true: every voice is done, held after its passes at a plain weight, or a motion
  whose every subject has landed on its target. A retarget, a fade or a cue makes it false again.
- `handle.fade({ subject, over })` fades one subject out of a voice, which plays on for the rest.
  Once the ramp ends the voice forgets the subject (its record, its lane position and a motion
  patch's state for it) and no longer reaches it; a motion patch's `to` brings it back, met afresh.
  `mix.drop(subject)` clears it too. It keeps the voice on its lane.
- `tween`'s `ms` may be a function of the subject, asked each time one of its stretches starts.
- `hold: 'before' | 'after' | 'both'` on a voice. Before, a subject shows the voice's first frame
  while the voice is pending and while the subject waits out its `stagger`; after, a finite loop
  shows its last frame once its passes are done and stays, `held`, until faded. `fade.in` counts
  from the first frame shown. What WAAPI calls `fill`.
- `handle.played` resolves true when a finite loop's last pass ends, false if the voice leaves
  first. It never rejects.

### Fixed

- A `keys` or stateless `fn` voice naming one subject and writing one channel fills from its
  channel's crowd, as a motion voice does, where it took the general path. On teitou 10k `fn`
  voices of one subject each read by `pull` take 0.7 of the time they did.
- A voice naming its subjects that is cued, starts or retires relinks only those subjects, and
  joins or leaves its crowd in place, where it made every subject relink and the lanes qualify
  every voice again: a frame stopping one of 10k such voices and cueing another fell from about
  9 ms to 0.6 by `pull` on teitou. `mix.drop` looks only at the voices over every subject and
  those naming the one dropped, where it walked every voice.
- `mix.drop` frees a subject from a voice faded off it with `handle.fade({ subject })`, and a mix
  whose last ramp of that kind is dropped can read `inert` again; it also frees the subject from a
  motion patch that another voice plays on after the voice naming the subject left.
- `pull` reads a list it read before in the same order from the lanes in one run, checking the
  frame once rather than per subject: a tween voice over 10k subjects read by `pull` takes about
  0.83 of the time it did on teitou.
- A lane gives a `vec(1)` channel an array of one, as the general path does, where it gave a
  bare number; and a motion voice on one folds without making an array per subject per frame.
- A `tween` divides elapsed by its length in milliseconds, so a point a whole fraction of the way
  in lands exactly: 150 ms into a 200 ms linear tween from 0 to 100 reads 75, not 74.99999999999999.
- `pull` over a list read again in the same order skips looking each subject up, and copies lane
  values a column at a time; a motion voice's lane fills in one loop. One tween voice over 10k
  subjects read by `pull` takes 0.59–0.66 of the time it did on teitou; a spring 0.68–0.74.
- Motion voices of one subject each fill from one crowd of flat rows per channel, and `sync` visits
  only voices with something due: 10k tween voices of one subject each take 0.54–0.59 of the time
  they did on teitou, 100k take 0.31–0.33.

## 0.3.0

### Breaking

- `spring` and `glide` build patches of a third form, `'motion'`, instead of `'fn'`, and carry
  their kind and constants on `patch.motion`, a `MotionSpec`. `Patch.form` and `Engine.runs` take
  `'motion'`, so an engine that declares `runs` must list it to run a spring or a glide. A motion
  patch throws when two of its subjects, or a subject's start, target and velocity, or a `to` or
  `push`, move on different numbers of axes. It makes a subject's first stretch at its first `to`
  or `push` as well as at its first read, so `read(subject, at)` answers from then on.
- An untimed retarget lands at the subject's own voice time at the mix's latest sync, not at the
  subject's next read, so a subject the host did not probe changes at the same moment as one it
  did; `read` with no time answers at that time, counting every change due by then. For a subject
  no frame of its voice has met yet, or still inside its stagger, an untimed change applies at its
  first read, after any timed change due by then, and `read` with no time returns undefined, as it
  does once the voice is gone. Changes apply in time order, not the order they were made.
- `drop(subject)` also forgets a motion patch's state for the subject, so it starts afresh.
- With lanes on, a stateless patch calling `setting.send` from `at` sends every frame for every
  subject the mix has met, probed that frame or not; and a patch that first calls `setting.keep`
  partway through playing can advance that state once more for one subject the host did not probe
  that frame.
- `mixHex`, and so the `hex` channel, blends in OKLCH rather than sRGB, taking hue the short way
  round and a gray end's hue from the other end. A crossfade from red to blue passes through
  0xba00c2 rather than 0x800080, and black to white through 0x636363 rather than 0x808080. A blend
  costs about 45 ns where the two ends repeat frame to frame and 210 ns where every call brings new
  colors, against 8 ns in sRGB. `hex({ space: 'srgb' })` keeps the sRGB blend.
- `Mix` has a `pull` method, so an engine's `create` must return a mix that implements it.

### Added

- `tween(writes, { from, to, ms, ease? })`, a motion patch that eases each subject from one value
  to another over `ms`, with `from` and `to` given per subject and read once when the mix first
  meets it. `to(subject, target)` retargets one subject from where it is over a full `ms` again,
  and `read` reports value and velocity as a spring's does. It runs on lanes as springs do, with
  each subject's endpoints as data, so a tween over every subject no longer needs a `fn` that looks
  its endpoints up on each call: in weasel's shape (10,000 string ids, endpoints in a map) a frame
  costs 0.83 of that `fn`'s and pauses for collection a quarter as long. A motion lane no longer
  allocates a delta per subject either, which takes a spring frame over 10,000 subjects to
  0.82–0.90 of the last build's. `MotionSpec` gains
  `{ kind: 'tween', ms, ease }`.
- Lanes: a channel every voice writing it can run that way is computed for every subject at once,
  in flat arrays, at the frame's first probe, rather than subject by subject, and gives the same
  pose. `keys`, a stateless `fn` and `motion` voices with a number weight qualify. Three `keys`
  voices over 10,000 subjects fell from 6.1 to 2.6 ms a frame. A lane whose subjects were mostly
  left unprobed last frame stops filling and its subjects take the general path until probes pick
  up again, so a host probing 5% of 10,000 subjects pays about what it would with lanes off, not
  ten times it. `MixOptions.lanes: false` turns lanes off. They cost a little on frames they
  don't serve: a voice per subject reads up to 7% slower at 10,000 subjects (about 20% at
  100–1,000, a few hundredths of a millisecond), a mix probing few of its subjects about 0.03 ms
  more, and a projection made every frame about 10% more.
- `mix.pull(subjects, { channel: Float64Array, ... })` writes each subject's pose into one array per
  channel, in the order given, giving what `probe(subject, out)` gives without a pose object per
  subject. A channel of `n` numbers takes `n` places a subject; one with no value writes NaN. While
  every voice runs on a lane it copies straight from the lanes: a frame of three `keys` voices
  over 10,000 subjects costs 0.84 of the same frame read through `probe`, a spring 0.91.
- `mix.project(timestamp)` reads the mix at another time without moving it: `probe` gives the pose
  then, and `assess` says per channel whether it is `exact`, `stepped` or `held`. Ahead it plays
  what is cued forward; behind it needs `MixOptions.history: { ms, every? }`, which keeps every
  handle change, the voices that left, and copies of stateful state, so a read back under `stepMs`
  lands on the pose the mix showed, and with `inputs` it records what input weight signals and the
  host fields patches `reads` held, so a read back over a `level` or a pointer is known. `Patch.clone` copies state `structuredClone` cannot.
- The score: a voice takes a `name` and an `anchor` placement, `start` or `in` and `out` or `end`,
  each a timestamp or another voice's mark (`after`, `with`, `before`, or `of` plus `mark`),
  selected by name, tag or written channel with a resolver. Each source can keep its own `score`,
  with names namespaced per score. `mix.announce(name, { at? })` puts a named mark on a score for
  anchors to wait on, and `mix.marks(from, to)` lists every mark the plan knows.
- `spring` and `glide` keep every stretch within the mix's history, so a read before a retarget
  finds where the subject was.
- A cue can name its subjects, `subjects: [a, b]`, in place of a `target`. The mix files the voice
  under each one, so a voice per subject costs the same as one voice: the first frame of 1,000
  subjects on a voice each fell from about 500 ms to 1 ms.

### Fixed

- A voice faded before its start plays once its start arrives. It used to stay out of every
  subject's fold until some other voice was cued or left.
- A probe after a `seek` in the same frame reads the voice where the seek put it, rather than the
  value an earlier probe that frame read before the seek. A stateful patch still steps once.
- A probe looks its subject up once rather than once per voice, which makes frames with several
  voices 5–12% faster.
- A `keys` patch reads a keyed `vec` channel into an array its voice reuses, rather than a new one
  each read, which halves collections at 10,000 subjects and leaves frame time unchanged.

- A finite loop's fade out starts when its last pass ended, not at the first frame after, so it
  plays the same at any frame rate.
- The published `package.json` no longer lists `workspaces: ["site"]`, which only the repo's docs
  site uses.

## 0.2.1

### Added

- Channel `bounds`: `sum`, `mul` and `max` take `{ bounds: [min, max] }`, and `vec` inherits its
  axis channel's. The mix clamps the folded value to the range, so stacked voices and a retarget
  that carries speed stop flat at the bound. Bounds are part of the channel's kind.

## 0.2.0

### Breaking

- A `keys` voice cued with `from: 'current'` now leaves at the velocity the subject had, taken from
  its last two probed poses, instead of on the first segment's own curve. A subject that was still
  leaves at rest. Only the first segment changes, and it still lands on its stop.
- `Handle` gains `ramp`, so an object written to stand in for a handle needs one.

### Added

- `handle.ramp(rate, over)`: eases a voice's playback rate to a new one over `over` ms, so a pause
  or a slow-motion does not snap. The voice clock integrates the ramp.

- `spring` and `glide`: momentum in closed form, per subject, so where a subject is does not depend
  on frame rate. `spring.to` retargets and `push` sets a velocity mid-flight, each starting the next
  stretch from where the subject is and how fast it moves; `read` returns both, for handing motion
  to another patch.

### Fixed

- Keyed stops, and a `from: 'current'` retarget, interpolate through the channel's own `lerp`, as
  the schema says. They used plain numeric interpolation unless `lerpBy` named one, so a keyed
  `hex` color blended its packed integer instead of its components. `lerpBy` still wins, and a
  `keys` patch read outside a mix uses the `kit` it names.

## 0.1.1

### Fixed

- Published from the release workflow through npm's trusted publishing, with a provenance
  statement. The code is 0.1.0's; only the version and this changelog differ.

## 0.1.0

First release, published by hand. A mix folds concurrent effects into one value per subject per frame: each effect runs
on its own clock with its own state and weight, and the rules for combining them belong to the
channel being written rather than to the effect writing it.

What is here: the stock channels (`sum`, `mul`, `max`, `last`, `vec`, `hex`), both authoring forms
for a patch (a function of phase, or a list of keyframes), voices with rates, loops, stagger, fade
envelopes and loci, the five signals (`peak`, `slew`, `lag`, `level`, `gate`) with their state
kept per voice and subject, per-subject state that catches up by its own gap or, under `stepMs`, at a
fixed interval so it plays the same at any frame rate, events a patch sends for the host to `drain`,
`handle.weightOf` for reading a voice's weight per subject, the checks that let one package's
patches mix into another's (`Channel.kind`, `Patch.kit` and `Patch.reads` checked at `cue`, and
`tags` to drain one package's events), and the `Engine` seam behind `mix`.

[klieg](https://github.com/orochi235/klieg) composes its motion, its effects and its lighting on
this, which is where the arithmetic was proven: that port changed no number and moved no baseline.

Zero runtime dependencies. ESM only. The design is `docs/schema.html`, shipped alongside.
