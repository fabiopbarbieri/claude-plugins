# claude-plugins

**English** · [Português (Brasil)](README.pt-BR.md)

[Claude Code mods](https://code.claude.com/docs/en/plugins/mods/create) by Fabio Barbieri, in one marketplace. Independent of Anthropic.

Each mod has a page that shows the problem it solves and how: [fabiopbarbieri.github.io/claude-plugins](https://fabiopbarbieri.github.io/claude-plugins/) (in Portuguese).

| Plugin | What it does | Claude Code |
| --- | --- | --- |
| [agents-progress](plugins/agents-progress/README.md) | A progress band above the prompt and a live pane of every subagent: model, tasks, context, cost and time. | 2.1.337+ |
| [better-compact](plugins/better-compact/README.md) (preview) | Automatic compaction uses a directed prompt written by the model itself, instead of the generic summary. Documentation in Portuguese. | tested on 2.1.352 |
| [test-progress](plugins/test-progress/README.md) | Runs your test suites in the background and shows their progress per module: JUnit, Karma, Playwright, pytest, RSpec and Rails. Documentation in Portuguese. | 2.1.296+ |

## Install

Add the marketplace once, then install the plugins you want:

```bash
claude plugin marketplace add fabiopbarbieri/claude-plugins
claude plugin install agents-progress@fabio-claude-plugins
claude plugin install better-compact@fabio-claude-plugins
claude plugin install test-progress@fabio-claude-plugins
```

The marketplace is named `fabio-claude-plugins`, not after the repository: Claude Code keeps names like `claude-plugins` for official marketplaces.

### Moving from the old repositories

The plugins used to live in `agents-progress` and `claude-test-progress`, now archived. Installs from them keep working but get no new versions. How to move: [agents-progress](plugins/agents-progress/README.md#moving-from-the-old-repository), [test-progress](plugins/test-progress/README.md#migrar-do-repositório-antigo).

## Repository

```text
.claude-plugin/marketplace.json   the catalog
plugins/<name>/                   one plugin: manifest, code, tests, docs, changelog
.github/workflows/                repository.yml for everything, <name>*.yml for each plugin
scripts/                          checks shared by the whole repository
```

Each plugin has its own version, changelog and tags (`<name>--v<version>`). Both histories were merged with their original commits, so older tags and links stay valid.

```bash
claude plugin validate . --strict
python3 -I scripts/check-marketplace.py
GITLEAKS_BIN=<path> bash scripts/scan-secrets.sh
```

Each plugin's own checks are in its README or contributing guide ([agents-progress](plugins/agents-progress/README.md#development), [test-progress](plugins/test-progress/CONTRIBUTING.md)).

## License

[MIT](LICENSE). agents-progress derives from savvy-progress, by johnnyvizz, and keeps [its own notice](plugins/agents-progress/LICENSE).
