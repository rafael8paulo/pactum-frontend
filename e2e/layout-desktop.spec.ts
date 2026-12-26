import { test, expect, type Page } from '@playwright/test';
import { criarDespesaViaApi, criarReceitaViaApi } from './support/api';
import { cadastrarELogar } from './support/session';

// Usuário próprio e vazio: totais e agrupamentos precisam ser exatos.
test.use({ storageState: { cookies: [], origins: [] }, viewport: { width: 1440, height: 900 } });

async function prepararMes(page: Page) {
  await cadastrarELogar(page, 'Usuário Desktop');
  await criarReceitaViaApi(page.request, { descricao: 'Salário', valor: 1000 });
  await criarDespesaViaApi(page.request, { descricao: 'Aluguel', valor: 300, status: 'PENDENTE' });
  await criarDespesaViaApi(page.request, { descricao: 'Água', valor: 50, status: 'AGENDADA' });
  await criarDespesaViaApi(page.request, { descricao: 'Internet', valor: 100, status: 'PAGA' });
  // O cache salvo no login não conhece o que foi criado pela API.
  await page.addInitScript(() => window.localStorage.removeItem('pactum-query-cache'));
}

const semRolagemHorizontal = (page: Page) =>
  page.evaluate(() => {
    const main = document.querySelector('main')!;
    return main.scrollWidth <= main.clientWidth;
  });

test('início: evolução à esquerda da coluna de pendências, e pagar atualiza o total', async ({
  page,
}) => {
  await prepararMes(page);
  await page.goto('/inicio');

  const aPagar = page.getByRole('region', { name: 'A pagar' });
  const evolucao = page.getByRole('heading', { name: /Evolução em \d{4}/ });
  await expect(aPagar).toContainText(/R\$\s*350,00/);
  await expect(evolucao).toBeVisible();
  await expect(async () => {
    const caixaEvolucao = (await evolucao.boundingBox())!;
    const caixaAPagar = (await aPagar.boundingBox())!;
    expect(caixaAPagar.x).toBeGreaterThan(caixaEvolucao.x + caixaEvolucao.width);
  }).toPass();

  await aPagar.getByRole('button', { name: 'Marcar Aluguel como paga' }).click();
  await expect(aPagar).not.toContainText('Aluguel');
  await expect(aPagar).toContainText(/R\$\s*50,00/);

  await page.setViewportSize({ width: 1024, height: 800 });
  await expect.poll(() => semRolagemHorizontal(page)).toBe(true);
});

test('lançamentos: grupos, busca, categorias e pagamento da despesa selecionada', async ({
  page,
}) => {
  await prepararMes(page);
  await page.goto('/lancamentos?tipo=despesa');

  const pendentes = page.getByRole('rowgroup', { name: 'Pendentes' });
  const pagas = page.getByRole('rowgroup', { name: 'Pagas' });
  const situacao = page.getByRole('region', { name: 'Situação do mês' });
  await expect(pendentes).toContainText('Aluguel');
  await expect(pagas).toContainText('Internet');
  await expect(situacao).toContainText(/R\$\s*350,00/);
  await expect(page.getByRole('region', { name: 'Por categoria' })).toContainText(/R\$\s*450,00/);
  await expect(page.getByRole('tab', { name: /Receitas · R\$\s*1\.000,00/ })).toBeVisible();

  const busca = page.getByRole('searchbox', { name: 'Buscar descrição' });
  await busca.fill('agua');
  await expect(page.getByRole('row').filter({ hasText: 'Água' })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Aluguel' })).toHaveCount(0);
  await busca.fill('');

  await page.getByRole('button', { name: /Aluguel/, pressed: false }).click();
  await situacao.getByRole('button', { name: 'Marcar Aluguel como paga' }).click();
  await expect(pagas).toContainText('Aluguel');
  await expect(situacao).toContainText(/R\$\s*50,00/);

  await page.setViewportSize({ width: 1024, height: 800 });
  await expect.poll(() => semRolagemHorizontal(page)).toBe(true);

  // No menor tamanho desktop o status segue editável, agora abaixo do valor.
  await page.setViewportSize({ width: 768, height: 800 });
  await expect(page.getByRole('columnheader', { name: 'Status' })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Status de Água' })).toBeVisible();
  await expect.poll(() => semRolagemHorizontal(page)).toBe(true);
});

test('início: card da meta lista os meses anteriores', async ({ page }) => {
  await cadastrarELogar(page, 'Usuário Histórico');

  // A API não deixa criar meta em mês encerrado: o histórico é simulado.
  const anterior = { valorMeta: 500, valorEconomizado: 800, percentual: 160, atingida: true };
  await page.route('**/api/v1/metas-economia/historico*', (route) =>
    route.fulfill({
      // Mesma origem de resposta da API real, para o CORS com credenciais.
      headers: {
        'access-control-allow-origin': new URL(page.url()).origin,
        'access-control-allow-credentials': 'true',
      },
      json: { ano: 2000, meses: [{ competencia: '2000-01', ...anterior }] },
    })
  );

  await page.goto('/mais/metas-economia');
  await page.getByLabel(/Quanto você quer guardar/).fill('100,00');
  await page.getByRole('button', { name: 'Definir meta' }).click();
  await expect(
    page.getByRole('progressbar', { name: 'Progresso da meta de economia' }).first()
  ).toBeVisible();
  await page.goto('/inicio');

  const meses = page.getByRole('list', { name: 'Meses anteriores' });
  await expect(meses).toContainText('janeiro de 2000');
  await expect(meses).toContainText(/R\$\s*800,00/);
});

test('novo lançamento pela barra lateral, trocando o tipo no diálogo', async ({ page }) => {
  await cadastrarELogar(page, 'Usuário Novo Lançamento');

  await page.getByRole('button', { name: 'Novo lançamento' }).click();
  await page.getByRole('tab', { name: 'Receita', exact: true }).click();
  const dialogo = page.getByRole('dialog', { name: 'Nova Receita' });
  await dialogo.getByLabel('Descrição').fill('Freela');
  await dialogo.getByLabel('Valor (R$)').fill('200,00');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialogo).toBeHidden();

  await expect(page.getByRole('region', { name: 'Resumo do mês' })).toContainText(
    /Para onde vai a receita de R\$\s*200,00/
  );
});
