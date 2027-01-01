# Changelog

This package follows [semver](https://semver.org) and shares the engine's version: each release of
`@msb235/blits` releases this package at the same number, and the release workflow refuses a
`panel-v*` tag that differs from it. Before 1.1.0, a breaking change bumped the minor version and
everything else the patch. The release workflow refuses a `panel-v*` tag with no
section here.

## Unreleased

- Pick and outline DOM subjects in same-origin frames, and clear page hover at cross-origin frame boundaries.

- Stop an interrupted page pick if the outline callback disposes the panel.

- Show modal blocking for dialogs in open shadow roots and clear it when a moved dialog leaves the top layer.

- Open the plan’s marks disclosure to read full labels, voice spans and times.

- Preserve circle stroke and fill on pages with SVG path styles.

- Backfill the first eligible grid sample in short plot histories.

- Sample circle outlines before simplifying strokes so clipped spans and wrap seams break the path.

- Combine watched channels from the final sample time even when a frame reads more than one grid cell.

- Restore live circle and outline overlays after the page removes their elements.

- Keep circle and outline overlays consistent when popover listeners redraw or dispose the panel.

- Plot numeric values under primitive map keys as well as string keys.

- Preserve the adapter receiver for callbacks registered with `offer()`, including inherited methods.

## 3.3.0

### Changed

- Built and tested against engine 3.3.0.

## 3.2.0

- Keep live plot channels and weights tied to the watched visit, including when other watchers move the mix or the host never probes the picked subject.

- Discard hover outlines for subjects the selected mix has dropped.

- Keep the active page hover when a different pointer exits, and restore the latest remaining pointer when needed.

- Consume Escape when it cancels page picking so the key does not also dismiss a page dialog.

- Omit untimed pre-sync reads from the time series.

- Keep one-component custom channels on the same plot when older engines omit pull shapes.

- Use engine-placed plan marks and keep canceled cues visible beside paged-out announcements. Older engines without the marks query show no plan marks.

- Fit the outline within the bounds of thin subjects.

- Keep page backdrop styles from dimming the page under panel outlines and circles.

- Restore active overlays to the top layer when the page hides their popovers.

- Preserve opening error handling when wire traffic is already in flight at subscription.

- Report opening state through the optional second `Source.subscribe` callback argument, including deferred wire snapshots.

- Release a wire listener when a buffered hello fails during connection setup.

- Deliver wire renewals in order after queued state, including during opening callbacks.

- Keep unfinished subscription snapshots silent when a label callback disposes the agent.

- Plot numeric pose values nested in maps with string keys.

- Preserve signed zero in values sent across the panel wire.

- Fit wide lane names and compact emoji tick labels to the available plot space.

- Start plan shading at the raw mix clock and leave room ahead during reverse playback.

- Refresh the history duration in the mix notes when the host changes it.

- Restore the floating panel after its host moves and end drags when it detaches.

- Keep the floating window above fullscreen content and preserve its size across modal dialogs.

- Let the clock button take back a hold request while its response is in flight.

- Explain disabled clock controls and prevent grid edits while another debugger holds the clock.

- Keep picks, clock controls, and pointer outlines aligned with the current page connection.

- Clear stale voice weights when another panel joins between a pick and its voice reading.

- Keep pick and circles controls in sync with outstanding commands across collapse and unmount.

- Show overlapping trace names when traces move beneath a stationary pointer.

- Keep custom top-bar controls clickable in floating panels.

- Keep the color playhead from jumping backward as it leaves the newest swatch.

- Keep the circles control within narrow sidebars.

- Reveal the full subject label when hovering over a clipped subject button.

- Plot watched reads at their own sample time and keep channels sampled at different times out of the same point.

- Only offer held grid writes when the loaded blits release supports them.

### Added

- A `renewed` event, which a `wireSource` sends its subscribers when `refresh()` asks the page for its state again,
  ahead of that state.

### Fixed

- The clock explains when a host transport grid prevents setting a mix grid, even if the visible grid is off.

- Restore the hold and playback rate when a wake callback rebuilds a mix during close.

- Keep the subject and plot already selected on a rebuilt mix when restoring its hold.

- Keep the last reached clock position available when scrubbing back between panel updates.

- Complete a page pick on the current mix even if refreshing another subject’s label fails.

- Preserve the current selection and hold when the target mix closes during labeling.

- Release a held clock after a read even when its remaining mixes are unlisted.

- Let an unselected mix be collected when its subjects refer back to it.

- Drop outlines for subjects that leave the selected mix, falling back to another hovered row.

- Finish publishing each pick, sample, snapshot and circle update before applying changes requested by app callbacks.

- Omit subjects removed by a label callback and release subject IDs when the agent is disposed.

- Keep a newer page-picking arm when it is claimed during a click.

- Disable held grid editing on older blits releases when the hold cannot write the mix’s grid.

- Draw bounded voices as circles only after the mix has two-dimensional positions.

- Adjacent color-strip swatches meet without seams at fractional browser zoom.

- The mounted debugger shows why its controls are unavailable while a native modal dialog blocks them.

- Trace titles follow the lines under a stationary pointer as the plot redraws.

- Pick and circles presses remain pending until their own replies. Closing a panel ends any pick it still owns, including after a lost cancel.

- A subject row still under the pointer transfers its outline when a panel changes sources.

- Ending a pointer hover restores the newest remaining outline across all panels and pointers.

- The plot lookahead uses raw mix time, so a grid cannot clip marks the page sent within that window.

- The plan shades and labels the time ahead on the left when a mix runs backward, including under a debugger hold.

- Plan labels keep accented letters and joined emoji intact when truncated.

- The plan keeps visible cancellation marks and reserves bar rows only for voices with visible bars.

- The color strip keeps the newest swatch visible when the playhead is in its pixel column.

- The color strip paints samples in time order during reverse playback and keeps right-edge samples inside the final pixel column.

- `ChannelPlot` and the color strip draw no playhead where it is outside the span they show. They pinned it to the nearer edge,
  where it read as a time it was not at.
- The grid menu sets the picked mix's grid or is off, with a title that says why. While held it changed every mix on a transport with a
  grid of its own, and free, there or on a mix from before grids, it did nothing.
- The note over a mix with no tape says its own clock is stopped where it is at rate 0. It offered playback, which a hold at any
  rate cannot give such a mix.
- A `Panel` whose source throws as it subscribes, as a `wireSource` over a wire that is down does, is let go of with the error. The source
  held on to it for as long as the source lived.
- Refreshing a `wireSource` empties the panel until the page answers. It kept the last page's mixes, plots and clock controls, and a page
  whose mix had the same id could be offered the scrub range of the one before.
- A seek or a press of the pick button that the source throws on, as a `Wire` over a socket still connecting does, leaves the scrub bar and the
  button as they were. Both showed what was asked for until the connection was renewed.
- The window is no higher than the page an on-screen keyboard leaves showing, so its lists scroll to their ends above it.
- Under pinch zoom, panning reaches all of a window opened from a pill near the page's edge. The window moved with the view, showing the
  same half of itself.
- A page that moves the panel's host to another place in one step leaves the panel over everything else. It fell out of the top layer
  until the next scroll or resize.
- A pinch that starts on the pill or the window's top bar, or on a button in either, zooms the page. Chromium itself zooms
  from no slider, so there a pinch on the scrub bar still does not.
- Collapsing the window, or docking it, after its corner was dragged to resize it gives the pill, or the docked panel, its own size. It
  kept the window's. Opened again, the window has the size it was left at.
- The mix list names a grid under 10 ms, and a rate under 0.1 a second, to two digits: `grid 8.3 ms · 120/s`. A grid under
  half a millisecond read as 0 ms, and one over 200 seconds as 0/s.
- The subject filter finds a label whose İ has another mark by an i with that mark: `í` finds `İ` with an acute.
- A press in a menu or dialog that a host's `bar` controls open through a React portal no longer drags the panel.
- Switching mixes ends the outline of a subject hovered in the panel's list that the new mix does not know. The box stayed
  over it until the next hover.
- With circles on and no circle to draw, as after a switch to a mix with no bounded voice, the panel puts nothing over the page
  and runs no frame loop. Both come back once a bounded voice is listed, within half a second where the app makes no frames.
- A `labelOf` that picks another mix as the subject list is refreshed leaves that mix's subjects listed, and a patch or
  weight that picks another subject as the panel reads the old one leaves nothing of the old one in its plot, voices or marks.
- Disposing the panel, turning its hold off, or switching mixes from inside a patch, easing or signal of the held mix
  frees the clock once that read is done. The clock stayed held, with nothing left to free it by.
- The panel keeps a hold only while its clock has the selected mix. One dropped from its transport left the step button
  moving the others there, and a switch whose `onWake` asked for a hold left the old mix held as if it were the new.
  A hold also passes to a mix left on the clock when its own closes as it is taken, and is let go when the app
  selects a mix off the clock meanwhile and comes back. A switch lists the subjects cued as it lets the old clock go.
- The README and `MountOptions.history` say that a mix on a transport has the transport's history, so a shared transport too
  has to be made after `mount()` to be scrubbed.
- The step button is off where the mix's clock stops before the step's end, as one ramping to rate 0 does without a tape. It
  was on, and did nothing.
- A voice's circle is drawn where the mix's positions have two axes, whatever fields its ball sets: one with no `y` is
  at 0, and a `z` is not read. A ball with no `z` over three axes, which is a sphere, is no longer drawn as a circle.
- A voice's circle shows the pieces a camera's clip plane leaves of it down to a small fraction of a degree, and is broken
  where the app's `screen` jumps. A piece between two of the 16 points it starts from was not drawn, and a jump had a line across it.
- A voice's circle is drawn whole where the app's `screen` returns the same point object each time, written anew.
- A panel that opens while the app's `labelOf` picks another mix or subject shows what was picked. It ended with that
  mix selected and the subjects of the one before.
- While the app makes no frames, the panel keeps up with a hold another panel takes or frees, a voice cued or changed,
  and a new grid, within half a second, and draws the circle of a voice cued meanwhile. Only the subject list kept up.
- A pick on the page, and a hold taken back when its mix is made again, finish though the app's `screen` throws as the
  circles are drawn. The pick changed mixes and selected nothing, and the hold was lost. The error still reaches the page.
- A panel that closes no longer turns off a pick armed by an `arm` command that names no `viewer`, and such a command
  takes over a pick another viewer armed, as any later one does.
- The panel shows picking armed whenever it is, though the app's `labelOf` throws or turns picking off as it is armed.
  A throw left the page taking clicks with no panel told of it, and a disarm left the button on with nothing armed.
- The scrub bar goes back to the page's own time when a `wireSource` is refreshed with a seek still unanswered. A seek
  lost while the connection was down left the bar at a time the page never went to.
- Pressing the pick button again before the page answers the first press cancels it, and the button shows at once what
  was asked for. Over a slow connection both presses armed picking.
- Closing or collapsing a panel turns off a pick it armed while its opening state was still arriving. The page was
  left taking clicks.
- The note over a held mix that has never synced no longer offers stepping while the step button is off, with an agent
  that leaves out `canStep`.
- Dragging the floating panel by its mix name or time no longer selects that text.
- Voice names stay readable in a narrow window: the state and weight go below the name where they leave it too little
  room. At phone widths the name had no room at all.
- A pen leaving one subject's row while the mouse is over another brings back the mouse's outline, and a panel that
  closes leaves the outline another panel shows over a connection of its own. Either cleared it. The `outline` command
  carries an optional `viewer`, and one with no subject that names a viewer ends that viewer's outline alone.
- The floating panel stays where it is put, and drags with the pointer, whatever its host does. A scaled host moved it
  twice as far, and one that slid away took the panel with it. The pill and window are popovers in the top layer, so
  the host does not scale, clip or cover them either; in a browser without popovers they stay fixed elements of it.

## 3.1.1

### Changed

- Built and tested against engine 3.1.1.

## 3.1.0

### Added

- `Samples.all` reads the samples kept, oldest first.

### Fixed

- Short docked panels scroll to expose wrapped controls, history notes, and both content panes.
- Long voice names wrap so voice state and weight remain visible.
- The selected subject keeps its accent background and border.
- The subject filter wraps below the pick button when the sidebar is too narrow to show both.
- The floating panel and its collapsed pill fit beside classic scrollbars.
- The floating window fits the available height when mobile browser bars are visible.
- A voice that runs past the plan's axis is drawn over the time it plays: its arrow no longer begins
  before the voice does, names the voice on hover, and stays clear of the arrow on the next row.
- Voices that share a track each keep their own hue in the plan, the one their weight is plotted in. A
  tick where marks of several voices land is gray.
- A cue canceled before it begins shows its marks in the plan and no bar. It had one from the left
  edge to its cancellation, as if it had played. `MarkInfo` carries an optional `unplayed`.
- "read, not shown" marks only the channels the panel read itself. Pulling some of a subject's channels
  had it on them all, and it was on the `weightOf` plot, whose weights are never read that way. `Sample`
  carries an optional `readKeys`, and `Samples.series()` a `panelRead`.
- Hovering a `ChannelPlot` where lines coincide or cross names them all, where it named only the top one.
- `ChannelPlot` draws values past `1e300` where they lie on its axis. It drew them outside the plot, so a
  channel that stays at `1e308` showed nothing.
- Picking a subject keeps the plan's marks from before its first sample on the axis. On a mix running
  backward those are the marks to come, and they vanished.
- `ColorStrip` keeps its last pixel for the color shown there when a later sample starts right at the end of
  its `range`.
- Channels pulled into one shared array each plot their own values, not those of the one written
  last.
- A probe of one `role` no longer replaces the subject's own pose in the plots.
- A `pull` made after a `probe` in the same frame plots the values it read. The probe's always
  showed.
- The history plotted for a newly picked subject carries the times a mix with a `grid` sampled at,
  one sample for each. It carried the times asked for, so one pose showed at several times and the
  next live sample erased the newest of them.
- Marks stay on the plots as a mix turns to run backward, and on the way back down a rate ramp
  through 0. Marks the mix had already played vanished as it turned, and one on the return leg never
  showed.
- An announced mark that only a history store has no longer hides every other mark. The rest show,
  those ahead among them.
- A subscriber that throws no longer keeps an event from the others, or cuts short the command that
  raised it, in `agent` and in `wireSource`. Its error is thrown again on a microtask, so `dispose`
  and an unmount no longer throw it. One that throws from the state it is first sent still throws
  from `subscribe`.
- Two subscriptions of one handler to a `wireSource` are two, as with `agent`. The second heard
  nothing of its own, and the first one's cleanup stopped both.
- A second subscriber to a `wireSource` gets the samples plotted so far. Its plots opened empty, and
  stayed so while the mix was idle.
- A refresh whose snapshot cannot be sent, as while a wire reconnects, no longer stops `serve`
  listening. The next refresh is answered.
- Mounting a panel before taking the last one off, over and over, no longer keeps every past panel's
  `history` default.
- `HoldInfo.seek` is documented as counting every viewer's seeks, and `HoldInfo.seekAck` as the one
  that says whose was answered.
- A subscriber to the page side that throws, replies or disposes from an event no longer lands inside a
  half-made change. Every subscriber hears an event before the next one, a reply's events follow it, and
  nothing arrives after a dispose. A subscriber that replied could leave another showing circles that
  were off.
- A subscriber that changes an event of its first snapshot no longer changes what others are sent.
- Letting go of a hold cancels it while it waits for a closed mix to be made again, and while it is being
  taken. Picking another mix cancels one that waits, so the rebuilt mix no longer takes the panel back.
- Switching mixes from a held one stops where the app's `onWake` or `labelOf` disposes the panel or picks
  another mix meanwhile. It went on to watch the mix it was switching to, for good after a dispose.
- When a held mix closes and `labelOf` throws for the mix left on its clock, the panel picks nothing and
  frees the clock. It stayed on the closed mix with the clock held.
- An `outline` command that arrives after a switch to another mix clears the outline. It outlined a subject
  of the mix before.
- An `outline` or `pick` callback that disposes the panel leaves no outline on the page.
- Circles, and the outline of what is under the pointer while picking, follow the page as it scrolls, lays
  out or animates with the mix paused or not synced. They stayed where the last mix frame or pointer move
  put them. While picking is armed with the pointer on the page, `pick` runs each animation frame.
- An app's `pick`, `outline` or `screen` that throws leaves no outline or circles behind, and the panel still
  hears of the change it was drawn for.
- A voice's circle is drawn along its real boundary through any `screen`, a perspective camera's among them,
  and left out where `screen` gives no finite point. It was an ellipse fitted to three points.
- Picking on the page takes the element clicked and what holds it, and no longer a subject behind it: a click
  on a menu or dialog open over a listed element is a miss.
- Pressing a button from the keyboard while picking no longer asks `pick` about the page's top left corner. It
  picks the subject the button is or is inside, and otherwise the button works and picking stays armed.
- A docked panel that turns into the closed pill disarms its pick, as collapsing the window does. The next
  click on the page still picked, with no pick button showing.
- The note over a mix without a tape offers stepping only once the clock is held and can step. While the
  clock was free it promised stepping to a mix paused at rate 0, which has none.
- The grid menu keeps every preset beside a grid close to one, such as 33.334 ms beside 30/s, and names in
  ms a grid that is no round rate. The close grid took the preset's place and its label, so the preset could
  not be chosen.
- The floating window scrolls to its panes in a short viewport, as a short docked panel does. The bar and the
  history note could fill it and leave the panes cut off.
- Screen readers hear whether picking and circles are on, and which subject is picked. Only color said so.
- A `subscribe` that throws because the app's `labelOf` did no longer calls the subscriber first, with part of
  the state.
- A `dispose` made from inside a subscriber lets the event it was made on reach every other subscriber, then
  sends what taking the panel off raises. The others heard that first, and never the event itself.
- A panel that subscribes to a `wireSource` just after another mix was picked is no longer sent the marks, voices,
  subjects and hold of the mix before.
- A later subscriber to a `wireSource` gets the samples of a source that never sends a `picked` event.
- `serve` unsubscribes from its source when the snapshot for a refresh cannot be sent. Each failed refresh left
  one more subscription that closing it did not end.
- A subscriber to a `wireSource` that throws from the state it is first sent is let go when that state arrives
  after `subscribe` returned: over a channel that answers later, as the extension's does, or from inside
  another event. It stayed subscribed. `serve` marks the events that are that state.
- Marks ahead show for a mix made by a copy of blits before `Watched.marks` while its clock ramps to a stop or
  runs backward.
- Closing or collapsing a panel no longer cancels the pick another panel armed over a connection of its own. `arm`
  and `arming` carry an optional `viewer`, and an `arm` off that names one leaves another viewer's arm alone.
- Hovering the row of an element that is hidden or off the page draws no outline. It drew one at the page's top
  left corner.
- Picking on the page goes by what is under the pointer while an element has the pointer captured, for the outline
  and the click alike. A move outlined the element capturing it, and a click picked that.
- Closing or moving the panel under a still pointer while picking outlines the subject it uncovers.
- A `pick` callback that turns picking off while it answers a click leaves that click to the page and picks nothing.
- The pick button turns off, and a click still picks, where the app's `outline` throws for a hovered row as picking
  ends.
- The outline and the circles show over an open dialog, popover or fullscreen element, and where their subjects are
  on a page whose root element is transformed, filtered or contained. A dialog hid them, and such a root moved and
  scaled them.
- Where another watcher moves the mix on before the panel hears of a frame, the channels the host did not pull
  plot as that frame had them, from history, or not at all. They plotted the newer frame's values, and the
  voices' newer weights, at the older time.
- A picked subject's plot on a grid starts within the ten seconds it is filled for, not up to one grid interval before.
- A channel whose value is an array of one number keeps one line in the plots whether the host pulls or probes it.
  Pulled, it plotted as `offset`, and probed as `offset[0]`, unless its `kind` was a `vec`.

## 3.0.0

### Fixed

- The panel's glyph buttons (hold, step, open and collapse) are named by what they do for a screen
  reader, not by their glyph.
- The subject filter keeps dotless ı apart from i, so searching for “kir” no longer lists “kır”.
- Unmounting or collapsing the panel finishes when another subscriber throws as picking is disarmed.
  A queued draw could still run after the unmount, and the window stayed open.
- The note over a mix without a tape no longer offers stepping while the step button is disabled.
- After the page behind a wire is replaced, the scrub bar reaches only as far as the new page's hold
  has gone.
- Collapsing the panel disarms its pick on a slow channel too, where a late report that an earlier
  pick was canceled had made it forget the new one. `arm` and `arming` carry an optional `seq`.
- Deselecting a mix sends an empty subject list, so a second viewer on the same wire no longer lists
  the old mix's subjects.
- The grid menu sets the picked mix's grid while its clock is held, as it does while free. It set the
  grid of every mix on the transport, or nothing where another mix had a different one.
- The grid menu no longer lists two options with the same label for a grid close to a preset, such as
  41.67 ms beside 24/s.
- Tapping a subject on a touchscreen keeps the outline of the row the mouse is over.
- The floating panel can be dragged inside a host element that takes focus.
- Dragging the panel ends when the left button is let go, even with another button still down.
- The floating panel stays in the viewport when a host element with a transform, filter or containment
  positions it. It was placed from that element's corner, and could sit out of reach.
- The floating panel stays in the part of the page a pinch zoom shows.

## 2.0.0

### Added

- A gridded mix shows its grid in the mix list (`grid 83 ms · 12/s`), and a grid menu beside the
  rate menu sets the picked mix's grid. A held clock's step moves one grid interval on a grid, and
  the clock readout, playhead and plotted samples read the rounded time the mix samples at.

### Changed

- A hold outlasts a rebuild: when the held mix closes with nothing else on its clock, the panel
  remembers its name and rate, and holds the first mix of that name registered before the next
  frame, at that rate, instead of letting the clock go.

### Fixed

- The scrubber keeps its forward limit across mixes held on the same transport. The panel reports
  sub-second history and describes playback controls for a hold without a tape.
- Subject filtering matches sharp S and dotted I. Row outlines follow the subject and remain
  visible while picking is armed. Several viewers can hover without clearing each other’s outline.
- Collapsing or unmounting disarms the panel’s picker. Keyboard toggles keep focus on the panel,
  and the pill returns to its saved position. Only the primary button drags the window.
- Plan labels keep their left-to-right plotting positions on right-to-left pages.

- Panel subscribers receive wire events in order, with independent payloads. Several mounted or
  separately bundled panels share history ownership and leave each other's controls usable.
- Debug overlays follow client coordinates through page scroll and transforms. Bound overlays
  only appear for two-axis circles and preserve the direction of a projected circle's axes.
- Pull samples preserve absent colors and vector shape, and read channels the host did not pull.
  The plan orders visible lanes, separates overlapping bars, and keeps track labels within the
  plot. Plot labels identify fallback reads, and passive charts allow vertical touch scrolling.

## 1.11.0

### Changed

- Built and tested against engine 1.11.0.

## 1.10.0

### Changed

- Built and tested against engine 1.10.0.

## 1.9.0

### Fixed

- The plan hides voices outside its time range, groups coincident marks across a track, and keeps continuation arrows and mark labels within the axis.

- Color strips clear gaps correctly at pixel boundaries, and weight plots keep retired voices’ names while their marks remain visible.

- Numeric plots scale to the visible trace, keep their sample range when the requested range is empty, and leave gaps at invalid timestamps.

- The panel can step a held mix with a tape when the host has paused its clock.

- The panel sorts marks by their plotted time while playback runs backward.
- The panel keeps marks reached by long, slow ramps within the plotted mix-time window.
- Marks in retained history stay at their original mix times during reverse playback.
- A failed panel mount removes its host and restores the prior history setting.
- The panel’s history default remains in use until its last mounted panel is removed.
- A nonnumeric plot frame cap falls back to the default without disabling time-based eviction.
- Plot keys distinguish literal dots and brackets in field names from nested vector and affine paths.
- Plots include numeric fields at any depth in a pose, while skipping circular references.
- A numeric or color pose field named `__proto__` is included in plot samples.
- Serving a wire cleans up interrupted subscriptions and repeated refreshes during synchronous snapshots.
- Closed wire sources ignore new subscriptions, refreshes, and commands.
- Refreshing a panel clears old plot samples and backfills from the current page.
- Additional subscribers to a wire source immediately receive the mix and selection state.
- Wire receivers ignore malformed and non-object messages on shared channels.
- The wire codec preserves records with dollar-prefixed keys, including literal number-marker records.
- Keep a debug hold when the selected mix closes and another listed mix shares its transport.

- Clear stale voice weights and plan data as soon as a new subject or mix is selected.

- Clear the old clock controls immediately when switching mixes.

- Disable the frame-step button while the mix cannot advance.

- Concurrent panels keep their pending scrubs until the agent acknowledges their own request. Wire peers may include a viewer identifier and echo it in seekAck.

- The scrubber forgets earlier requests when its page releases the clock or is replaced.

- Switching the mounted panel to a different page clears the old outline without clearing any outline on the new page.

- Subject search matches both forms of lowercase Greek sigma and canonically equivalent accented labels.

- Dragging a floating panel by touch moves the panel instead of scrolling the page.

- The collapsed panel shortens long mix names to keep its Open button on screen.

- The floating panel can start a new drag after collapsing or docking during a previous drag.

- Dragging respects viewport and panel size changes and never reverts the open state.

- Host links and other interactive controls in the floating panel bar keep their own pointer gestures.

- Bounds overlays follow the horizontal and vertical scales of the host’s screen coordinates.

- Custom outlines display across the full rectangle even when a projected axis is flipped.

- A throwing custom picker disarms and leaves the original click available to the page.

- Moving the pointer onto the panel clears the page picker’s hover outline.

- Page picking finds tracked elements inside open shadow roots.

- A disposed panel no longer keeps subjects from its last scene alive.

- Disposing the panel releases its clock, watchers, and overlays even when a subscriber throws.

- A throwing subject label leaves an automatic mix selection untouched.

- A panel subscription that throws during initialization no longer receives later updates.

- Page picking still finds a subject after its previous mix closes.

- A delayed subject command from another mix no longer selects a subject the current mix has never met.

- Plots use host pull rows when a subject was read through pull, including when a host pulls channels separately.

- Selecting a subject at a very large mix timestamp no longer stalls the panel’s history backfill.

- The panel recognizes host probes for NaN subjects and keeps their selection IDs after the list expires.

- A mix can list, select, sample, and outline an undefined subject.

- The panel reports the current clock rate if a rate command is rejected.

- Function subjects keep their IDs while they live, including when they temporarily leave a mix’s subject list.

- Editing tags in one panel subscriber’s event no longer changes another subscriber’s voice metadata.

- The panel shows when another debugger frees a mix’s clock.

- The panel's scrub bar stays where it was dragged until the page answers that seek: over a slow
  connection, such as the DevTools extension's, a clock reading sent before the seek arrived no
  longer snaps it back. The `seek` command takes an optional `seq`, which `agent()` echoes in
  `HoldInfo.seek`.
- The panel's circles button and a voice's ◯ marker count only bounds it can draw: a voice bounded
  by a finder no longer enables a toggle that draws nothing. `VoiceInfo` gains `circled`, which
  says so.
- The panel lists a voice with an `around` weight cued before the mix's first `plot` as bounded
  once the mix is plotted, so the circles button can be turned on to draw it.
- The panel's pick button stays enabled while picking is armed, so it can be turned off after the
  page's last mix goes away.
- The panel's rate menu lists the held clock's rate when it is none of its presets, such as ×0.75
  set by the page, rather than showing ×0.
- The panel's step button is disabled while the held mix has never synced, which has nothing to
  step, rather than enabled and doing nothing.
- The panel's scrub bar reaches as far as every clock reading went, including readings that came
  in the same frame as a later one: it no longer loses the latest time when a seek answers within
  that frame, and no longer keeps an earlier hold's reach after the clock is freed and held again.
- Picking another subject in the panel clears the last one's plots at once, rather than showing
  them under the new pick until the next frame.
- A `Panel` given another `source` forgets what the last one sent, so it no longer plots the old
  page's samples, or lists its subjects, under the new page's pick.
- The outline the panel draws around a hovered subject on the page clears when its row goes away
  under the pointer: filtered out, collapsed with the window, or unmounted with the panel.
- Dragging the floating panel follows only the finger or pointer that started the drag: a second
  touch no longer pulls it elsewhere or ends the drag when it lifts.
- The floating panel keeps all of its pill or window on screen, measuring it, rather than only a
  120 px corner: its open, collapse, and resize controls stay reachable when it is dragged to the
  right edge, opened in a narrow viewport, or left there as the viewport narrows. The window is
  also no wider or taller than the viewport.
- A docked panel in a narrow pane gives its sidebar at most 40% of the width, so the plots stay in
  view rather than being pushed past the pane's edge.
- The panel's top bar wraps its controls onto another line when the window is too narrow for them,
  and caps the mix menu's width, so a long mix name no longer pushes the collapse button out of
  the window.
- The panel's plan draws the arrow of a voice that plays on from its start, rather than before it,
  when it starts at the right edge.
- The panel's plan gives its rows to voices on its time axis, so voices that ended before it no
  longer fill every row and hide one still to come.
- The panel's plan gives a voice with no track a lane of its own even when another voice plays on
  a track named like it, such as `#1`.
- `ColorStrip` shows a sample at the right edge of its range, as the last sample is when no
  `range` is given, and paints each pixel with one sample's color, so a translucent color sampled
  more often than once a pixel no longer shows more opaque than it is.
- `ChannelPlot` clips its lines to the plot, so samples outside a given `range` no longer draw
  over the page beside it.
- `ChannelPlot` draws a value with no finite neighbor as a dot, so a channel with a single sample,
  as when a subject is picked while its mix is held, shows its value instead of an empty plot.
- `ChannelPlot` gives a channel with huge values, such as one that stays at `1e20` or spans
  `-1e308` to `1e308`, a finite y-axis with room above and below its line, rather than a flat or
  infinite one.
- `ChannelPlot` and `ColorStrip` draw a `range` shorter than a millisecond as given, rather than
  widening it to a second, and widen a span of samples shorter than a second to the second their
  documentation promises.
- A docked panel no longer keeps the floating window's 200 px minimum height, so in a pane shorter
  than that (a DevTools pane docked at the bottom, say) it fits the pane instead of clipping its lists
  and plots.
- `agent()` that throws while starting, as when the page's sole mix has a `labelOf` that throws,
  takes back the registry listener and the mix watch it had made, rather than leaving them on a
  page nothing can dispose them from.

## 1.8.2

### Changed

- Built and tested against engine 1.8.2.

## 1.8.1

### Changed

- Built and tested against engine 1.8.1.

## 1.8.0

### Changed

- Built and tested against engine 1.8.0.

## 1.7.0

### Changed

- Built and tested against engine 1.7.0.

## 1.6.0

### Changed

- Built and tested against engine 1.6.0.

## 1.5.3

### Changed

- Built and tested against engine 1.5.3.

## 1.5.2

### Changed

- Built and tested against engine 1.5.2.

## 1.5.1

### Changed

- Built and tested against engine 1.5.1.

## 1.5.0

### Fixed

- The scrub bar stays where it was put until the page reports the clock, where it snapped back to
  the time before the seek and could seek back there. In the DevTools extension, whose replies
  come late, a scrub mostly went nowhere.
- A hold whose release throws no longer leaves the panel's hold controls stuck on it.
- Two panels taken off in the order they were mounted, the second naming its own `history`, leave
  no history default behind; the first one's 10 s came back and stayed on every mix made after.
- A mounted panel forgets number and string subjects once no mix lists them, where it used to
  keep every one it had seen.
- The `weightOf` plot draws a line for each voice when two share a name, where it used to draw
  one. `Series` takes an optional `label`, which `ChannelPlot` shows on hover.
- A panel that outlives its page's agent (a DevTools panel across a reload) no longer keeps
  "◎ pick" lit when the new agent is not picking, where the first press to turn it off did
  nothing.

## 1.4.0

### Changed

- Built and tested against engine 1.4.0.

## 1.3.0

### Fixed

- Marks plot at their mix time by the mix's own clock, so one behind a rate change, a ramp, or a
  pause lands where it plays. Marks announced ahead of a paused mix are left out, where they all
  showed at one moment.

### Changed

- Bundles weasel 1.18.0, where it bundled 1.17.1.

## 1.2.0

### Fixed

- A plot holding one sample, before the first frame or on picking a subject while paused, labels
  its time axis across a second, not in ticks a nanosecond apart.

## 1.1.1

### Breaking

- `@msb235/blits` is a peer at exactly the panel's own version, where it was `^1.1.0`. An app on a
  different engine now fails to install, where before npm could pair it with a panel built for
  another.

### Changed

- weasel is bundled into the panel, at 1.17.1, where it was a dependency at 1.16.1. An app on any
  weasel no longer installs a second weasel, or the blits that weasel brought with it, under the
  panel. The panel's JavaScript grows from 56 KB to 84 KB gzipped.

## 1.1.0

### Breaking

- Released in lockstep with `@msb235/blits`, so 0.9.0 is followed by 1.1.0.
- `@msb235/blits` is a peer at `^1.1.0`, where it was `^1.0.0`. The plan's lanes need the `track` it
  reports.

### Added

- The plan draws a lane per `track`, each of its voices a bar on it, and a lane of its own for a
  voice with none. The lane cap and its "more" count now count lanes, not voices.

## 0.9.0

### Breaking

- `@msb235/blits` is a peer at `^1.0.0`, where it was `^0.20.0`. Built and tested against engine
  1.0.0; nothing here uses what that release changed.

### Changed

- Takes `@weasel-js/history`, `theme` and `ui` at 1.16.1, where they were 1.12.0.

## 0.8.0

### Breaking

- `@msb235/blits` is a peer at `^0.20.0`, where it was `^0.19.0`. Built and tested against engine
  0.20.0; nothing here uses what that release changed.

## 0.7.0

### Breaking

- `@msb235/blits` is a peer at `^0.19.0`, where it was `^0.18.0`. Built and tested against engine
  0.19.0; nothing here uses what that release changed.

## 0.6.0

### Breaking

- `@msb235/blits` is a peer at `^0.18.0`, where it was `^0.17.0`. Built and tested against engine
  0.18.0; ◎ pick uses its `Watched.knows`.

### Fixed

- ◎ pick finds a subject that a mix other than the selected one reads only through `pull`, such
  as an instance index, and switches to that mix. It looked only in subject lists, which leave
  out what an unwatched mix reads.

## 0.5.0

### Breaking

- `@msb235/blits` is a peer at `^0.17.0`, where it was `^0.16.0`. Built and tested against engine
  0.17.0; the color and `affine` plots use its `Watched.kinds`, `layersOf`, and `partsOf`.

### Added

- A color channel, blend modes included, plots as a strip of the color it shows, over a
  checkerboard so its opacity reads, with a strip per layer under an ordered mode. An `affine`
  channel plots as its parts. Both used to plot one chart per stored number: 18 for an `overlay`
  channel, none of them a color.
- `readPose`, which reads a pose the way the plots show it.

## 0.4.1

### Fixed

- A panel that subscribes late, such as one reloaded, gets the picked mix's subject list and
  voices at once. It used to wait for the list to change and for frames to run.

## 0.4.0

### Breaking

- `@msb235/blits` is a peer at `^0.16.0`, where it was `^0.15.0`. Built and tested against engine
  0.16.0; nothing here uses what that release changed.

## 0.3.1

### Fixed

- Built and tested against engine 0.15.1. The peer range, `^0.15.0`, is unchanged.

## 0.3.0

### Breaking

- `@msb235/blits` is a peer at `^0.15.0`, where it was `^0.14.0`. Engine 0.15.0 has breaking
  changes of its own, listed in its changelog.

### Added

- **◯ circles**, beside the voices, draws each bounded voice's circle on the page, in the voice's
  hue, and the voice list marks a bounded voice with ◯. The `screen` option, which `offer` takes
  too, says where a point in the mix's positions is on screen, for positions that are not client
  coordinates. The agent sends `bounded` on each voice and a `circles` event, and takes a
  `circles` command. Needs the engine's `within` on a watched voice, from 0.15.0.
- The panel shows the plan ahead of now: a lane per voice on the plots' time axis, from its start
  to its end with a tick at each mark it reaches on the way, an arrow where no end is known, and
  the marks the host announced. The axis runs 2 s past now, and on to the furthest mark known
  within 30 s. The agent sends them as a `marks` event, and the panel now passes over an event
  kind it does not know. `MarkInfo`, `AHEAD_MS`, and `AHEAD_CAP_MS` are exported, and
  `ChannelPlot` takes a `range` to draw.

## 0.2.0

### Breaking

- `@msb235/blits` is a peer at `^0.14.0`, where it was `^0.12.0`. Engine 0.13.0 has breaking
  changes of its own, listed in its changelog.

### Changed

- With one mix on the page and none picked, the panel picks it, so the clock controls work
  without opening the window first.
- The clock reads `1:05.20` past a minute and `2:03:07.50` past an hour, where it counted seconds
  only.

## 0.1.1

0.1.0 again, published from the release workflow with provenance; 0.1.0 went out by hand.

## 0.1.0

### Added

- `mount()`: a debugger window on the page for every blits mix on it. It starts as a pill in a
  corner with the clock controls, and opens into a window with the mix's subjects and voices and
  the picked subject's channels plotted over the last 10 s. It holds a mix's clock to pause, step
  and scrub it, and picks a subject from a list or by clicking it on the page. Mixes made after it
  keep 10 s of history so they can scrub back.
- `agent()` and the `Source` protocol: the page side of the panel, speaking only plain data, so a
  DevTools extension can host the same window across a message channel.
- `ChannelPlot`, the plot the window draws, which the blits playground draws too.
- `offer({ pick, outline })`: an app hands its own picking to whatever panel inspects the page,
  the in-page one or the DevTools extension's.
- `Panel`, with a `docked` layout and a `bar` slot for a host's own controls, `panelStyles`, and
  `wireSource` and `serve`, which carry the panel's protocol over any string channel.
