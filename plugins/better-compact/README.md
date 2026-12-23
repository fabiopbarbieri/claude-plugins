# better-compact

Mod do Claude Code: em vez do resumo genérico, a compactação automática usa um prompt direcionado, escrito pelo próprio modelo a partir da conversa (fork com a conversa inteira, sem ferramentas). O prompt cobre papel e objetivo, ordens em vigor, regras literais, decisões, situação com números, agentes e processos, caminhos, erros, pergunta pendente e próximos passos.

> **Aposentado em 23/12/2026.** Prefira a compactação nativa do Claude Code: ela já compacta sozinha e deixa você dizer o que o resumo deve guardar, numa seção `# Compact instructions` do CLAUDE.md. O mod não terá versões novas. Quem já o usa pode continuar, com os [limites](#limites) conhecidos, ou [desinstalar](#desinstalar).

## Instalação

```bash
claude plugin marketplace add fabiopbarbieri/claude-plugins
claude plugin install better-compact@fabio-claude-plugins
```

Para instalar só num projeto, rode o `install` dentro da pasta dele com `--scope local`.

Quem usa o mod antigo, `compactar-com-prompt@mods-locais`, deve desinstalá-lo antes, no mesmo escopo em que o instalou: com os dois ligados, ambos agem na mesma compactação.

```bash
claude plugin uninstall compactar-com-prompt@mods-locais --scope local
```

## Desinstalar

```bash
claude plugin uninstall better-compact@fabio-claude-plugins
```

Use o mesmo escopo da instalação, por exemplo com `--scope local`. Depois, rode `/reload-plugins` nas sessões abertas ou reinicie-as.

## Como funciona

- **Meio de turno (o caminho mais comum):** hook em `session.compact` para `auto` e `precompute` (só conversa principal e sem `instructions`): escreve o prompt e segue com ele. Em Haiku e Opus o fork levou 9 a 16 s, durante os quais a pessoa espera; o orçamento do hook não é consumido.
- **Fim de turno:** se os tokens passaram do gatilho (limite de autocompact menos a margem, padrão 4%), escreve o prompt e chama a compactação. Se a pessoa começar outro turno, desiste. Se o fork falhar, não repete até uma compactação ou até os tokens crescerem 5% do limite.
- **Prompt preparado velho:** o prompt do `precompute` só é repassado ao `auto` se a conversa ainda contém o que ele cobriu. `/compact` manual, compactação de plugin, `/clear` e `/resume` o descartam.
- **Falhou?** Fork sem resposta, vazio, erro ou acima do teto (180 s) vira compactação normal. `/compact` manual e subagentes ficam intocados.
- Limite e se o autocompact está ligado vêm do Claude Code; sem limite, o mod não faz nada.

## Uso

`/better-compact on|off|status|prompt`:

- `on` e `off` valem para a sessão.
- `status` (ou sem argumento) mostra limite, gatilho, tokens e a última compactação: caminho, se usou o prompt, tokens, duração, custo do fork e falha.
- `prompt` mostra o último prompt usado.

## Opções

Em `pluginConfigs`, só em escopo de usuário:

| Opção | Padrão | O que faz |
| --- | --- | --- |
| `margemPct` | `4` | Gatilho do fim de turno: limite de autocompact menos esta porcentagem dele. |
| `tetoForkSeg` | `180` | Tempo máximo, em segundos, para o modelo escrever o prompt. |
| `modoPrecompute` | `instructions` | `instructions` repassa ao `auto` o prompt do precompute, o que na pior hipótese custa um resumo; `puro` deixa o `auto` sem `instructions`. |

## Limites

- Com a margem padrão de 4%, a faixa do gatilho de fim de turno é estreita: um turno que cresce mais do que isso compacta no meio.
- O fork custa uma chamada a mais (conversa lida do cache e 1 a 3 mil tokens de saída).
- No transcript, a compactação do mod aparece como `manual`; o caminho real fica no `status`.
- O caminho `precompute` -> `auto` não foi provado na prática: o motor não emitiu `precompute` em janela de 100 mil, nem em Haiku nem em Opus, mesmo com `precomputeCompactionEnabled`. A lógica está coberta só por testes unitários.
- O prompt da compactação e as mensagens do mod são sempre em português do Brasil.
- Testado com o Claude Code 2.1.352; versões anteriores não foram conferidas na prática.

## Desenvolvimento

Dentro de `plugins/better-compact`:

```bash
claude plugin validate . --strict
claude plugin test .
```

## Licença

[MIT](LICENSE).
