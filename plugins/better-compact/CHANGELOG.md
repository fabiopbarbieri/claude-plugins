# Changelog

Mudanças notáveis do better-compact. O projeto segue o [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Alterado

- O mod passa a ser apresentado como preview no README, no catálogo do marketplace e no site.

## [0.1.1] - 2026-12-22

### Alterado

- Padrão de `margemPct` de 1% para 4%: a compactação no fim do turno começa um pouco antes do limite. Quem já definiu a opção mantém o próprio valor.

## [0.1.0] - 2026-12-20

Primeira versão publicada. O mod era o `compactar-com-prompt`, de um marketplace local.

### Adicionado

- Compactação automática (`auto`, `precompute` e fim de turno) com um prompt direcionado, escrito pelo próprio modelo por um fork da conversa, sem ferramentas.
- Comando `/better-compact on|off|status|prompt`.
- Opções `margemPct`, `tetoForkSeg` e `modoPrecompute`.
