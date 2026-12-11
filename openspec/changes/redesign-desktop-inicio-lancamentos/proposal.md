## Why

O layout mobile está bom, mas o desktop de `/inicio` e `/lancamentos` desperdiça espaço e não responde de imediato "quanto sobra" e "o que falta pagar". O redesign aprovado está em `pactum.pen` (`Início — Desktop` e `Lançamentos — Desktop`).

## What Changes

- Sidebar desktop com marca, botão **Novo lançamento** e bloco do usuário (tema e sair); o Header perde esses itens.
- `/inicio`: bloco único de saldo com a alocação da receita (despesas, meta, livre), gráfico anual, card **A pagar** e card de meta com meses anteriores.
- `/lancamentos`: totais no seletor de tipo, busca por descrição, despesas agrupadas por status e painel lateral com situação do mês e totais por categoria.
- Layout mobile inalterado.

## Capabilities

### New Capabilities

- `desktop-inicio-lancamentos-ui`: apresentação desktop das telas Início e Lançamentos e do shell que as acompanha.

### Modified Capabilities

## Impact

Somente `pactum-frontend`. Nenhum endpoint novo: tudo vem de resumo, despesas, receitas, metas e contas recorrentes já existentes.
