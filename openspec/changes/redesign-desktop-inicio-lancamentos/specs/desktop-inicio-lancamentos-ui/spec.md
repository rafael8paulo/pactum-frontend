## ADDED Requirements

### Requirement: Shell desktop com ações na Sidebar
Em telas a partir de 768px o sistema SHALL exibir na Sidebar o botão "Novo lançamento", o nome do usuário, a troca de tema e o botão "Sair".

#### Scenario: Novo lançamento a partir de qualquer tela
- **WHEN** o usuário clica em "Novo lançamento"
- **THEN** um diálogo permite cadastrar despesa ou receita, começando pelo tipo da tela atual

### Requirement: Saldo e alocação da receita no Início
O sistema SHALL exibir o saldo do mês e como a receita se divide entre despesas, meta de economia e valor livre.

#### Scenario: Mês com meta coberta
- **WHEN** receitas menos despesas supera a meta
- **THEN** são exibidos o valor reservado para a meta, o valor livre e o "Disponível após a meta"

#### Scenario: Meta não coberta
- **WHEN** o saldo é menor que a meta
- **THEN** o valor livre dá lugar a "Falta para a meta"

#### Scenario: Sem meta
- **WHEN** a competência não tem meta
- **THEN** a coluna da meta mostra "Sem meta" com o link "Definir meta"

### Requirement: Despesas em aberto no Início
O sistema SHALL listar as despesas pendentes e agendadas do mês, com total e ação de marcar como paga.

#### Scenario: Marcar como paga
- **WHEN** o usuário aciona "Marcar <descrição> como paga"
- **THEN** a despesa sai da lista e o total é atualizado

### Requirement: Lançamentos desktop agrupados com resumo lateral
O sistema SHALL agrupar as despesas por status com subtotal, permitir busca por descrição e exibir o total em aberto e os totais por categoria.

#### Scenario: Busca sem diferenciar acentos
- **WHEN** o usuário digita "agua"
- **THEN** a despesa "Água" continua visível e as demais somem

#### Scenario: Pagar a despesa selecionada
- **WHEN** o usuário seleciona uma despesa em aberto e aciona o botão do painel
- **THEN** ela passa ao grupo "Pagas"
