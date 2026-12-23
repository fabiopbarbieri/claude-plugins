# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A Claude Code marketplace with three mods: `plugins/agents-progress` (guide: [its CLAUDE.md](plugins/agents-progress/.claude/CLAUDE.md)), `plugins/better-compact` (retired, kept for existing installs; guide: [its CLAUDE.md](plugins/better-compact/.claude/CLAUDE.md)) and `plugins/test-progress` (guide: [its CONTRIBUTING.md](plugins/test-progress/CONTRIBUTING.md), in Portuguese). They share no code. Run a plugin's commands from its folder.

## Names that installs depend on

- The marketplace is `fabio-claude-plugins`. The repository is `claude-plugins`, a name Claude Code refuses for a marketplace ("impersonates an official Anthropic/Claude marketplace").
- A folder in `plugins/`, its catalog entry and its `plugin.json` carry the same name, and the version sits only in `plugin.json`. `scripts/check-marketplace.py` checks this.
- `claude-test-progress` inside test-progress (Karma reporter, pane id, temporary folders, Windows job names, npm package name) is an identifier in use, not a leftover of the old repository's name. Leave it.
- A plugin's guidance for Claude goes in its `.claude/CLAUDE.md`. `validate --strict` fails on a `CLAUDE.md` at a plugin's root.

## Checks

```bash
claude plugin validate . --strict                                     # the catalog
python3 -I scripts/check-marketplace.py
(cd plugins/agents-progress && claude plugin validate . --strict && claude plugin test . && python3 -I scripts/check-consistency.py)
(cd plugins/better-compact && claude plugin validate . --strict && claude plugin test .)
(cd plugins/test-progress && claude plugin validate . --strict && claude plugin test . && python3 scripts/check.py --smoke)
(cd plugins/test-progress && python3 -B -m unittest discover -s tests/release -p 'test_*.py')
```

## Site

`docs/` is the GitHub Pages site, served from `main:/docs` with no build step: an index and one page per plugin, static HTML sharing `docs/assets/site.css` and `site.js`.

- Each page restates its plugin's README, which stays the source of truth. A README change to behaviour, options, install commands or versions goes to that plugin's page in the same pull request, as its own commit: a commit that touches only `docs/` bumps no plugin.
- `docs/assets/img/` holds copies of the plugins' pictures, because Pages cannot reach `plugins/`. Copy them again when the originals are redrawn.
- Links inside `docs/` are relative: the site is served under `/claude-plugins/`.
- The pages are in pt-BR. `DESIGN.md` records the visual system and `PRODUCT.md` the brief: read both before changing how a page looks or what it claims.

## CI

- `repository.yml` and `test-progress-quality.yml` run on every pull request because their checks are required (`Marketplace`, `Secrets (tree and history)` and the two `Collector`). Never give them a `paths` filter: a filtered required check stays pending forever.
- The other workflows run only on pull requests that touch their plugin, and on every push to `main`. The test-progress release check needs them green on the chosen commit.
- A new workflow with a `push` trigger goes into `WORKFLOWS` or `NOT_GATES` of `plugins/test-progress/scripts/check-release.py`; a release test fails until it does.

## Commits and releases

- Gitmoji plus Conventional Commits, in English (`✨ feat(pane): …`). Keep a commit inside one plugin: test-progress computes its version from the commits that touch its folder, so a `feat` that also touches it bumps it.
- `main` changes only through pull requests. The maintainer merges with the ruleset bypass (`gh pr merge N --merge --admin`).
- Merge with a merge commit or rebase. Never rewrite `main`: tags, changelog links and `IMPORTED` in `plugins/test-progress/scripts/release.py` point at original SHAs.
- agents-progress releases by hand ([its CLAUDE.md](plugins/agents-progress/.claude/CLAUDE.md)); better-compact by hand too ([its CLAUDE.md](plugins/better-compact/.claude/CLAUDE.md)); test-progress through a generated pull request ([RELEASING](plugins/test-progress/docs/RELEASING.md)). Tags are `<plugin>--v<version>`.
