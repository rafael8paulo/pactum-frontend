import { test, expect, type Page } from '@playwright/test';
import { cadastrarELogar } from './support/session';

test.use({ storageState: { cookies: [], origins: [] } });

function registrarBuscas(page: Page) {
  const urls: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'GET' && r.url().includes('/api/v1/')) urls.push(r.url());
  });
  return (trecho: string) => urls.filter((u) => u.includes(trecho)).length;
}

test('evolução de fevereiro vem de uma única busca, sem o histórico anual', async ({ page }) => {
  await cadastrarELogar(page, 'Usuário Série');
  const buscas = registrarBuscas(page);

  await page.goto('/inicio?competencia=2026-02');
  const evolucao = page.getByRole('region', { name: 'Evolução dos últimos seis meses' });
  await expect(evolucao).toContainText(/Set.*Out.*Nov.*Dez.*Jan.*Fev/);
  await page.waitForLoadState('networkidle');

  expect(buscas('/resumo/serie?de=2025-09&ate=2026-02')).toBe(1);
  expect(buscas('/resumo/serie')).toBe(1);
  expect(buscas('/resumo/anual')).toBe(0);
});

test('roteiro acompanha cadastro e remoção sem buscar as listas', async ({ page }) => {
  await cadastrarELogar(page, 'Usuário Roteiro');
  const buscas = registrarBuscas(page);
  await page.reload();
  const roteiro = page.getByRole('region', { name: 'Configuração inicial' });
  await expect(roteiro).toContainText('0 de 3');
  await page.waitForLoadState('networkidle');
  expect(buscas('/onboarding/status')).toBe(1);
  expect(buscas('/formas-pagamento')).toBe(0);

  await roteiro.getByRole('link', { name: /forma de pagamento/ }).click();
  await page.getByRole('button', { name: 'Nova Forma de Pagamento' }).click();
  await page.getByLabel('Nome').fill('Conta teste');
  await page.getByLabel('Tipo').click();
  await page.getByRole('option').first().click();
  await page.getByRole('dialog').locator('button[type=submit]').click();
  await expect(page.getByText('Forma de pagamento cadastrada com sucesso.')).toBeVisible();

  const inicio = page.getByRole('link', { name: 'Início' }).filter({ visible: true });
  await inicio.click();
  await expect(roteiro).toContainText('1 de 3');

  await roteiro.page().goBack();
  await page.getByRole('button', { name: 'Remover' }).first().click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Remover' }).click();
  await expect(page.getByText('Conta teste')).toHaveCount(0);
  await inicio.click();
  await expect(roteiro).toContainText('0 de 3');
});
