## Context

Referência visual: `pactum.pen`. O breakpoint desktop continua `md` (768px); duas colunas a partir de `xl` (1280px). Em `/lancamentos`, a coluna Categoria só aparece a partir de 1400px; abaixo disso a categoria vai para baixo da descrição. Abaixo de 1024px o status vai para baixo do valor.

## Decisions

- **Busca no cliente.** Filtra a lista já carregada, sem parâmetro novo na API.
- **Filtro de status mantido.** O desenho mostra só o de categoria, mas `?status=` já é usado por links; removê-lo seria perder função.
- **Ordenação dentro do grupo.** Os cabeçalhos continuam ordenando, agora dentro de cada status.
- **Gráfico sem linha de saldo.** O saldo do mês passa a aparecer no tooltip.
- **Subtítulo do lançamento** só com dado real: "Recorrente" e a forma de pagamento, via `contaRecorrenteId`.
- **Dias restantes** incluem o dia de hoje, como a API de metas.
- **Cálculos em `lib/`** (`resumo/alocacao`, `lancamentos/totais`, `lancamentos/busca`) para terem teste unitário.
- Esta mudança substitui as regras de "três cards" e de "nome do usuário no Header" das specs `dashboard-resumo` e `dashboard-layout`.
