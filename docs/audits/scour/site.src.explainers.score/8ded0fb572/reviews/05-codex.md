## Scrubbing and pausing leave the previous audio playing through the effects
- where: site/src/explainers/score/sing.ts:106 (choir)
- scenario: Enable Sound, play to a held chord and scrub back to the count-in or pause. `hush()` cancels bookings and fades the note handles, but leaves the choir bus open, so audio already in the delay and the six-second reverb continues over the silent destination or paused picture. The attachment promises to hush what was sounding when playback stops moving.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/sing.ts
- size: function
- cause: hush only stops sources upstream of the effects
- confidence: sure

## A new score can replay the previous score's echo and reverb
- where: site/src/explainers/score/sing.ts:76 (choir)
- scenario: Change key during playback with Sound on, or switch Sound off and back on during a held note. Closing the old attachment mutes the post-insert fader but leaves the shared inserts and their signal history intact. The replacement immediately unmutes that same fader, so part of the old performance can be heard over the new one. A replacement should start with a clean effects path.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/sing.ts
- size: function
- cause: effects state shared across attachment lifetimes
- confidence: sure

## Playback rate moves note onsets without moving their lengths
- where: site/src/explainers/score/sing.ts:133 (choir)
- scenario: While the Score is playing, use the debug panel to slow its mix to half rate. The booker follows the new clock for each onset, but `sing` still gets the original tempo's `Note.ms`. A held chord or choir syllable releases far before its corresponding beat or line ends. At a faster rate adjacent notes can overlap beyond their score lengths.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts, site/src/explainers/score/instrument.ts
- size: design
- cause: onset times use the mix clock but note lengths use unscaled audio time
- confidence: sure

## A cut before line 2 starts advances the score without shortening its advertised duration
- where: site/src/explainers/score/song.ts:262 (songMs)
- scenario: At the default 160 BPM and zero answer lag, set “Cut line 2 at” to 6000 ms, a value the slider accepts before line 2's 8160 ms start. The event fades the pending line, giving it an earlier end mark, and the following voices anchor to that end. `songMs` subtracts zero because the cut precedes the original start. The timeline and repeat boundary leave several extra seconds after the actual tail. The cut event and duration calculation should agree about whether a pending line can be cut.
- evidence: read
- severity: medium
- fix: site/src/explainers/Score.tsx, site/src/explainers/score/cut.ts
- size: function
- cause: duration calculation assumes cuts only apply to started voices
- confidence: sure

## A syllable can light up for the first time after its audio has been cut
- where: site/src/explainers/score/song.ts:172 (sung)
- scenario: At the default tempo and lag with Sound on, set the cut to 8650 ms. Line 2's audio begins fading around mix time 8667 ms and the cut stops its already-booked future notes. The second syllable (“else”), due at 8722.5 ms, still lights and takes over the ball during the line's 120 ms visual fade because the patch continues through its later onsets. The fade should dim the syllables sung before the cut without lighting an unsung syllable.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/cut.ts
- size: function
- cause: fade reduces pose weight without stopping progression through the syllables
- confidence: sure

## The stage draws upcoming words and chord names in a border color
- where: site/src/explainers/score/stage.ts:88 (stage)
- scenario: Pause the score at the count-in or scrub to the start of a line on a phone. The upcoming lyrics and chord names are drawn in `--rule` over `--panel`, a contrast ratio below 1.5:1 in both site themes. The responsive layout can also shrink the words below the nominal 22 px. The words readers are meant to follow need readable contrast before they light up.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/stage.ts
- size: line
- cause: unlit text uses the border color token
- confidence: sure

## The stage hides active lines when a part overlaps itself
- where: site/src/explainers/score/stage.ts:41 (lineOf)
- scenario: At the default tempo and lag, set “Cut line 2 at” to 6000 ms. The early fade of the pending line pulls the second chorus forward into the first chorus. When both are singing, the chorus row picks the first matching handle in cue order, so it omits the second chorus's first syllables and ball movement. The timeline should prevent this overlap or the stage should represent the overlapping voices.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/cut.ts, site/src/explainers/Score.tsx
- size: design
- cause: one displayed line per part assumes mutually exclusive voice lifetimes
- confidence: sure

## Files read

site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts

<!-- done: 7 findings, files read: 3 -->
