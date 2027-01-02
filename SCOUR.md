# What scour's agents should know about blits

## Reviewers

Read the repo's CLAUDE.md first. A demo or explainer under `site/` or `apps/` that keeps its own clock, animates in
frame-loop math, or leaves a mix unnamed breaks its rules, and that is a defect. Per docs/decisions.md's Behavior
entries on callbacks and numbers, a refused input or NaN out from NaN in is not a defect. Nor is a copy that differs
from structuredClone only past the limit set there under "What blits copies has a limit".

## Fixers

Every fix a user of the published packages could notice gets a line under "Unreleased" in that package's CHANGELOG.md. A
mix's `sync` and everything it calls under `src/engine/` and `src/gpu/` run every frame: no new check goes on that path.
Validate a spec where it is built (cue, voice, and mix construction, and loading), or narrow its type. Only a
creation-time refusal gets a test, in test/input-contract.test.ts; other bad-input tests are throwaway.
