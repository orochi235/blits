# What blits copies

**Status: approved by Mike, 2026-12-15.**

For whoever works on `src/engine/mix/debug/clone.ts`, `src/testing` or the scour rules. Answers: which values the
engine promises to copy, what is not a defect past that, and which code could go in 2.0.

## The problem

blits copies values it didn't make: a patch's state, a pose's values, samples, and debugger snapshots. Each
unusual object a review thought of became a defect: Node Buffers, resizable buffers, typed-array subclasses,
other realms, getters that throw, symbol keys. skulkr has 59 undismissed defects in `clone.ts` and
`testing/deep.ts`, most of them low. With no stated limit, the next review will find the next object.

The first draft of this design cut the code for all of them. That doesn't hold up: much of it has since been
promised. `Probed.pose` is documented as copied the way `structuredClone` copies (`types/watch.ts`), the
changelog promises folds independent copies of views over shared memory and `checkPatch` checks on symbols,
descriptors, Maps and buffers, and the default state clone is documented as `structuredClone`.

## Goals

- One written limit on what is copied, where authors and reviewers both read it.
- No change in what any published version does.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. Write the limit, keep the code (recommended)** | Ends the supply of new defects. An afternoon. Breaks nothing | `clone.ts` and `deep.ts` stay as long as they are |
| B. Cut to plain data now | Removes most of both files | Breaks documented promises, so it is a major release; and a fold given a shared view by reference would write into the channel's rest |
| C. Leave it | Free | The defects keep coming |

## The limit

| Value | What blits promises |
|---|---|
| State and what `setting.keep` holds | What `structuredClone` gives, or the patch's own `clone` |
| A pose's values in a fold | Arrays, plain objects and buffer views copied; anything else by reference, or the channel's `copy` |
| Samples for velocity, retargets and history | As now: copied where blits can, else by reference. `Channel.copy` is not asked |
| Debugger snapshots | What `structuredClone` gives, keeping by reference what it refuses |

**Past the limit, and not a defect:** a difference from `structuredClone` that shows only with proxies, objects from
another realm, objects whose built-in methods were replaced, getters that change their answer or other values as
they are read, or properties added to arrays and buffers. What blits does with those today stays, but it is not
owed.

`checkPatch` follows the same limit. Its existing checks stay. A mutation it misses in private state, weak
collections, or an object past the limit isn't a defect.

## Building it

1. Put the table in the docs for `Patch.state`, `Patch.clone`, `Channel.copy` and `checkPatch`, and the patch library guide.
2. Add the limit to `docs/decisions.md`, and one line to the reviewer rules in `skulkr.config.mjs` that points at it.
3. Add approach B to the 2.0 entry in `docs/TODO.md`, with its three known costs: the documented promises it
   withdraws, an isolating copy that folds, `checkDriver` and debugger snapshots still need, and a way for channels
   whose values change in place to be sampled.
