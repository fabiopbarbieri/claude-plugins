# Changelog

Mudanças notáveis do better-compact. O projeto segue o [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Alterado

- O mod está aposentado em favor da compactação nativa do Claude Code e não terá versões novas. O README, o catálogo do marketplace e o site dizem isso. O comportamento não muda para quem já o instalou.

## [0.1.1] - 2026-12-22

### Alterado

- Padrão de `margemPct` de 1% para 4%: a compactação no fim do turno começa um pouco antes do limite. Quem já definiu a opção mantém o próprio valor.

## [0.1.0] - 2026-12-20

Primeira versão publicada. O mod era o `compactar-com-prompt`, de um marketplace local.

### Adicionado

- Compactação automática (`auto`, `precompute` e fim de turno) com um prompt direcionado, escrito pelo próprio modelo por um fork da conversa, sem ferramentas.
- Comando `/better-compact on|off|status|prompt`.
- Opções `margemPct`, `tetoForkSeg` e `modoPrecompute`.
