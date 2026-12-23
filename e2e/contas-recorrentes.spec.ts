import { test, expect } from '@playwright/test';

test('vigência fora do intervalo mostra erro e não envia a requisição', async ({ page }) => {
  const envios: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/api/v1/contas-recorrentes')) {
      envios.push(request.url());
    }
  });

  await page.goto('/recorrentes');
  await page.getByRole('button', { name: 'Nova Conta Recorrente' }).click();
  const dialogo = page.getByRole('dialog');
  await dialogo.getByLabel('Competência início').fill('1999-12');
  await dialogo.getByLabel('Data da primeira cobrança').fill('1999-12-10');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();

  await expect(dialogo.getByText('Competência deve estar entre 2000-01 e 2100-12')).toBeVisible();
  expect(envios).toEqual([]);
});
