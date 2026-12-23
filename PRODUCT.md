# Product

<!-- impeccable:product-schema 1 -->

> Inferred on 2026-12-22 from the repository and the request "um GitHub Pages pra cada plugin, bem visual, que explique o objetivo e como ele chega nesse objetivo". The ask round (language, audience, stack) went unanswered, so lines marked (inferred) began as assumptions. The maintainer reviewed the site that day, asked for every page in pt-BR and for better-compact to read as preview, and approved it for publishing.

## Platform

web

## Stack

delegated: static HTML/CSS/JS in `docs/`, served by GitHub Pages from `main:/docs`, no build step and no new workflow (inferred; a push workflow would have to be listed in `plugins/test-progress/scripts/check-release.py`).

## Users

Developers who already use Claude Code in a terminal or the desktop app, arriving from GitHub or a shared link, deciding whether a mod is worth installing (inferred).

## Product Purpose

Three independent Claude Code mods in one marketplace, `fabio-claude-plugins`. The site gives each one a page that states the problem it exists for and shows the mechanism that solves it, ending in the install command.

- agents-progress: see subagents work. A progress band above the prompt and a live pane of every subagent.
- better-compact (retired): automatic compaction uses a directed prompt the model writes itself, instead of the generic summary.
- test-progress: test suites run in the background and report progress per module in a pane.

## Positioning

Each mod draws inside Claude Code itself (band above the prompt, side pane) or changes one engine step (compaction), using the mods API. Independent of Anthropic.

## Operating Context

Terminal sessions, long delegated work, long test suites, long conversations that hit autocompact. Install is two CLI commands.

## Capabilities and Constraints

- Facts come from each plugin's README, which is the source of truth; the site must not claim more.
- better-compact: retired on 2026-12-23 in favour of Claude Code's native compaction. Its page stays as a record and ends in the uninstall command. The `precompute` to `auto` path is unproven in practice; tested on Claude Code 2.1.352 only.
- test-progress: 100% does not prove success; the plugin installs no runners.
- agents-progress: cost is an estimate.
- Versions are not hardcoded on the site, except engine floors the READMEs state.

## Brand Commitments

- agents-progress: pixel crab icon on near-black, coral #D97757; tier colors violet, orange, amber, blue, green.
- test-progress: logo with three status rows (green, lilac, red) on near-black, monospace wordmark, tagline "seus testes, ao vivo, no Claude Code".
- Every page is in pt-BR (asked by the user on 2026-12-22, replacing the earlier per-README split). Code, commands, tool names and quoted mod text stay as the mod writes them.

## Evidence on Hand

- `plugins/agents-progress/assets/terminal.png`, `desktop-dark.png`, `desktop-light.png`: drawn from the mod's own output, window is a mock-up.
- `plugins/test-progress/docs/assets/panel.png`, `logo.png`: panel with fictional projects.
- better-compact has no pictures. No testimonials, benchmarks or user counts exist: do not invent any.
