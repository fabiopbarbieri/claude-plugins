# CLAUDE.md

Guidance for Claude Code in `plugins/better-compact`. Commands run from this folder; what the whole repository shares is in the [root CLAUDE.md](../../../CLAUDE.md).

better-compact is a Claude Code mod: automatic compaction uses a directed prompt that the model writes itself (`$.model.fork`), instead of the generic summary. The README is the source of truth for behaviour, options and limits; keep it in step with every behaviour change. User-facing text (README, changelog, mod messages, fork prompt) is in pt-BR; identifiers are in Portuguese too.

Retired on 2026-12-23 in favour of Claude Code's native compaction: no new features and no new releases. Keep this folder, the catalog entry and the tags, because existing installs and links depend on them.

## Layout

- `hooks/register.ts`: hooks (`turn.complete`, `session.compact`, `session.load`, `turn.start`), the `/better-compact` command and the fork.
- `hooks/logica.ts`: pure decisions, without `$`.
- `types/index.d.ts`: the `PluginState['better-compact']` contract.
- `hooks/*.test.ts`: `claude plugin test .`.

## Checks

```bash
claude plugin validate . --strict   # also type-checks hooks and tests
claude plugin test .
npx -p typescript@5 tsc -p .
```

`tsc` extends `.claude-plugin/types/tsconfig.json`, which Git ignores and the engine writes when an interactive session loads the mod from this folder (`claude --plugin-dir .`).

## Releases

By hand. A user-facing change adds its entry under `## [Unreleased]` in `CHANGELOG.md`. The release commit (`🔖 release: <version>, <summary>`) moves `version` in `.claude-plugin/plugin.json` and renames that heading to `[<version>] - <date>`; it reaches `main` through a pull request. Then run `claude plugin tag . --push` from this folder and create a GitHub release from that section.
