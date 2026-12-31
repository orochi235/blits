# Recommendation brief for open maintainer questions (blits)

You draft recommendations; you change nothing. No edits, no commits, no `skulkr` calls, no tests run.

Repo: `/Users/mike/src/blits` (read at HEAD of `main`; other sessions commit there, so never write). Each
question you get is an `[maintainer]` entry in `docs/TODO.md` (Engine); find it by its bolded first words.
Where it names a scour area and defect (`core.x D12`), the full defect text is in
`~/.local/state/skulkr/blits/scour/<dir>/` (`ls ~/.local/state/skulkr/blits/scour/ | grep <area>`, then
grep the ledger there for the id), and earlier rulings are in `docs/audits/ledgers/rulings.jsonl`.

For each question:
1. Check it is still open: `git log --oneline -S'<identifier>'` / `--grep`, and the code it cites. If a
   later commit settled it, say `settled` with the sha.
2. Read the cited code and tests. Work out what each option really costs: which public exports or
   documented promises change, which tests break, what a site demo or companion package would see.
3. Recommend one option. Prefer the one that keeps state honest (a seek or replay restores everything it
   reaches, or says loudly what it doesn't), keeps public API additive, and doesn't narrow a promise a
   caller relies on. An option the entry doesn't list is fine if it is clearly better.

Your final reply is only these lines, one block per question, no preamble:

```
Q: <entry's bolded first words>
area: <area Dn, or "none">
options: <2–4 options, each under 15 words, recommended first>
pick: <recommended option> — <why, one or two sentences, citing file or test>
fix: <what a fixer does once it is decided, one or two sentences>
```
