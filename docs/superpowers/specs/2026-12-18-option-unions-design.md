# Options that exclude each other

## The fault

An option set such as a fade takes one of several forms, but is a plain object of optional fields. Each
reader told the forms apart itself: by whether a key was there, by whether its value was `undefined`, or by
which field it looked at first. So the same object meant different things in different places, and an
object that mixed two forms was followed in part and ignored in part.

## The structure

Each set has one reader, called where the host gives the options. The reader

- takes a field left `undefined` as one left out, except a fade's `subject`, which throws;
- refuses an object of two forms, of none, or with a field its form does not take; and
- gives back a value with its form as a tag, which is all the engine sees from then on.

| Set | Reader | Called from | Result |
| --- | --- | --- | --- |
| `FadeOptions`, `MuteOptions` | `handleFade`, `muteFade` | `Handle.fade`, `Mix.mute` | `Fade` |
| `Anchor` | `readAnchor` | `readSpec`, a show's `shifted` | `Target` |
| `VoiceSpec` | `readSpec` | `checkCue`, `reviveVoice` | `Cued`, which a `Voice` holds as its spec |
| `Easing` | `readEasing` | `curve`, a tween's copy of its easing | `EasingForm` |

`ProbeOptions` and `BoundSpec` have one reader each, so they get a check there and a type that agrees with it.

`describe` turns a `Target` back into the anchor it was read from, so a host sees what it wrote. The tape
holds the tagged fade, so a replayed fade or mute is the one that was made, not a second reading of the options.

## The types

Field names stay, and no discriminant is added. A form marks the fields it excludes `?: never`, so a valid call,
a conditional spread, and a spec built in a variable still compile. `test/option-unions.test.ts` holds calls that must
compile beside calls that must not.

## What stays as it was

A set with one check that every path reaches keeps its type. `docs/decisions.md` lists them.

## The guard

`test/option-readers.test.ts` reads `src/`. Only the listed modules may take `Anchor`, `Placement`, or the
fade types from the public types, no module may test for a form by its key or its field outside a reader, and each module that
makes a `Voice` must call `readSpec`.
