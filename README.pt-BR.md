# claude-plugins

[English](README.md) · **Português (Brasil)**

[Mods do Claude Code](https://code.claude.com/docs/en/plugins/mods/create) de Fabio Barbieri, em um só marketplace. Independente da Anthropic.

Cada mod tem uma página que mostra o problema que ele resolve e como: [fabiopbarbieri.github.io/claude-plugins](https://fabiopbarbieri.github.io/claude-plugins/).

| Plugin | O que faz | Claude Code |
| --- | --- | --- |
| [agents-progress](plugins/agents-progress/README.pt-BR.md) | Uma faixa de progresso acima do prompt e um painel ao vivo de cada subagente: modelo, tarefas, contexto, custo e tempo. | 2.1.337+ |
| [better-compact](plugins/better-compact/README.md) (preview) | A compactação automática usa um prompt direcionado, escrito pelo próprio modelo, em vez do resumo genérico. | testado na 2.1.352 |
| [test-progress](plugins/test-progress/README.md) | Roda suas suítes de teste em segundo plano e mostra o progresso por módulo: JUnit, Karma, Playwright, pytest, RSpec e Rails. | 2.1.296+ |

## Instalar

Adicione o marketplace uma vez e instale os plugins que quiser:

```bash
claude plugin marketplace add fabiopbarbieri/claude-plugins
claude plugin install agents-progress@fabio-claude-plugins
claude plugin install better-compact@fabio-claude-plugins
claude plugin install test-progress@fabio-claude-plugins
```

O marketplace se chama `fabio-claude-plugins`, e não como o repositório: o Claude Code reserva nomes como `claude-plugins` para marketplaces oficiais.

### Migrar dos repositórios antigos

Os plugins ficavam em `agents-progress` e `claude-test-progress`, agora arquivados. As instalações feitas a partir deles continuam funcionando, mas não recebem versões novas. Como trocar: [agents-progress](plugins/agents-progress/README.pt-BR.md#migrar-do-repositório-antigo), [test-progress](plugins/test-progress/README.md#migrar-do-repositório-antigo).

## Repositório

```text
.claude-plugin/marketplace.json   o catálogo
plugins/<nome>/                   um plugin: manifest, código, testes, docs, changelog
.github/workflows/                repository.yml para tudo, <nome>*.yml para cada plugin
scripts/                          verificações do repositório inteiro
```

Cada plugin tem versão, changelog e tags próprios (`<nome>--v<versão>`). Os dois históricos foram unidos com os commits originais, então tags e links antigos continuam válidos.

```bash
claude plugin validate . --strict
python3 -I scripts/check-marketplace.py
GITLEAKS_BIN=<caminho> bash scripts/scan-secrets.sh
```

As verificações de cada plugin estão no README dele ou no guia de contribuição ([agents-progress](plugins/agents-progress/README.pt-BR.md#desenvolvimento), [test-progress](plugins/test-progress/CONTRIBUTING.md)).

## Licença

[MIT](LICENSE). O agents-progress deriva do savvy-progress, de johnnyvizz, e mantém [o aviso dele](plugins/agents-progress/LICENSE).
