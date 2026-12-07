# Ruling proposals for skulkr scour defects (blits)

You propose rulings; you change nothing. No edits, no commits, no `skulkr scour rule` calls, no tests run.

Repo: `/Users/mike/src/blits` (read code at HEAD of `main`; another session commits there, so never write).
`S=~/src/skulkr/bin/skulkr.mjs`. For each area assigned to you, `node $S scour rule <area>` (run from the repo
root) lists each defect awaiting a ruling with claim, where, and the fixer's reason. The area's full defect text
(scenario, cause) is in `~/.local/state/skulkr/blits/scour/<area-or-ledger-dir>/` — find it with
`ls ~/.local/state/skulkr/blits/scour/ | grep <area>` and grep the ledger/scour.md there for the id.

Before deciding, check whether it is already handled:
- `docs/audits/scour/rulings.jsonl` (grep the area and id) — an earlier ruling may exist.
- `docs/TODO.md` — the question may already be filed (then propose `filed`, quoting the entry's first words).
- `git log --oneline -S'<identifier>'` or `git log --grep` — it may already be fixed (propose `fixed` with the sha).

Read the cited code before deciding. Then propose exactly one of:
- `fix` — a real defect a fixer can fix as described. Give the direction in one or two sentences.
- `dismiss` — not a defect; say why, citing code.
- `fixed` — already fixed; give the commit.
- `filed` — already filed in docs/TODO.md; quote the entry's first words.
- `question` — real, but it changes the engine's public behavior or API (anything exported from the published
  packages, types included) or needs a product/design call only the maintainer can make. Write it as a decision
  request in plain words: what the choice is, the options, and what turns on it — 2–4 sentences.

Context: site demos and explainers must run on blits' own clock (repo `CLAUDE.md`, "Demos run on blits"); a defect
saying a demo keeps its own clock is real by that rule, but several are covered by the open TODO question
"Explainers sync their mixes on the kit's fixed frame steps" and the logo-coupling question — check TODO.

An engine call that is the maintainer's (exported behavior or types) is a `question`; the session brings those to him.

Read in few, targeted calls. Your final reply is only the table, one line per defect:
`<area> | Dn | fix|dismiss|fixed|filed|question | <direction, reason, sha, TODO entry, or decision request>`
