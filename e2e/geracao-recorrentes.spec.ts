import { test, expect, type Page } from '@playwright/test';
import { LancamentosPage } from './pages/LancamentosPage';
import {
  competenciaRelativa,
  criarContaRecorrenteViaApi,
  criarReceitaViaApi,
  gerarTodosViaApi,
} from './support/api';
import { cadastrarELogar } from './support/session';
import { uniqueText } from './support/unique';

// Usuário próprio e vazio: saldo e meta dependem dos totais exatos do mês.
test.use({ storageState: { cookies: [], origins: [] } });

const visivel = (page: Page, texto: string | RegExp) =>
  page.getByText(texto).locator('visible=true');

// Navega pelo menu lateral: recarregar a página esconderia um cache desatualizado.
const irPara = (page: Page, nome: string) =>
  page.getByRole('complementary').getByRole('link', { name: nome }).click();

const progressoDaMeta = (page: Page) =>
  page.getByRole('region', { name: 'Meta de economia' }).getByRole('progressbar');

/** Usuário com receita de R$ 1.000, meta de R$ 2.000 e uma conta recorrente ainda sem lançamentos. */
async function prepararInicio(page: Page, valorPadrao: number, competenciaInicio: string) {
  await cadastrarELogar(page, 'Usuário Geração');
  await page.goto('/mais/metas-economia');
  await page.getByLabel(/Quanto você quer guardar/).fill('2000,00');
  await page.getByRole('button', { name: 'Definir meta' }).click();
  await expect(page.getByRole('button', { name: 'Ajustar meta' })).toBeVisible();

  const descricao = uniqueText('Aluguel');
  await criarReceitaViaApi(page.request, { descricao: uniqueText('Salário'), valor: 1000 });
  await criarContaRecorrenteViaApi(page.request, { descricao, valorPadrao, competenciaInicio });

  // Só nesta carga inicial: descarta o cache salvo, que não conhece os dados criados pela API.
  await page.addInitScript(() => window.localStorage.removeItem('pactum-query-cache'));
  await page.goto('/inicio');
  await expect(progressoDaMeta(page)).toHaveAttribute('aria-valuenow', '50');
  await expect(visivel(page, /-R\$\s*1\.000,00/)).toBeVisible();
  return descricao;
}

test('gerar o mês atualiza o total a pagar e a meta sem recarregar', async ({ page }) => {
  await prepararInicio(page, 800, competenciaRelativa(0));
  await expect(page.getByRole('region', { name: 'A pagar' })).toContainText('Nada a pagar');

  await irPara(page, 'Recorrentes');
  await page.getByRole('button', { name: /Gerar lançamentos de/ }).click();
  await expect(page.getByText(/1 lançamento gerado/)).toBeVisible();
  await irPara(page, 'Início');

  await expect(page.getByRole('region', { name: 'A pagar' })).toContainText('800,00');
  await expect(progressoDaMeta(page)).toHaveAttribute('aria-valuenow', '10');
  await expect(visivel(page, /-R\$\s*1\.800,00/)).toBeVisible();
});

test('gerar em lote atualiza o resumo e a meta sem recarregar', async ({ page }) => {
  await prepararInicio(page, 100, competenciaRelativa(-2));

  await irPara(page, 'Recorrentes');
  await page.getByRole('button', { name: /Gerar tudo/ }).click();
  await expect(page.getByText(/3 lançamentos gerados/)).toBeVisible();
  await irPara(page, 'Início');

  await expect(page.getByRole('region', { name: 'A pagar' })).toContainText('100,00');
  await expect(progressoDaMeta(page)).toHaveAttribute('aria-valuenow', '45');
  await expect(visivel(page, /-R\$\s*1\.100,00/)).toBeVisible();
});

test('mover a despesa para um mês que já tem a mesma conta é recusado', async ({ page }) => {
  await cadastrarELogar(page, 'Usuário Edição');
  const descricao = uniqueText('Aluguel');
  const anterior = competenciaRelativa(-1);
  const conta = await criarContaRecorrenteViaApi(page.request, {
    descricao,
    valorPadrao: 100,
    competenciaInicio: anterior,
  });
  await gerarTodosViaApi(page.request, conta.id);

  await page.addInitScript(() => window.localStorage.removeItem('pactum-query-cache'));
  const lancamentos = new LancamentosPage(page);
  await lancamentos.goto('despesa');
  await lancamentos.linha(descricao).getByRole('button', { name: 'Editar' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Editar Despesa' });
  await dialogo.getByLabel('Competência').fill(anterior);
  await dialogo.getByRole('button', { name: 'Salvar' }).click();

  await expect(
    page.getByText('Já existe um lançamento desta conta recorrente nesse mês')
  ).toBeVisible();
  await page.reload();
  await expect(lancamentos.linha(descricao)).toHaveCount(1);
});
