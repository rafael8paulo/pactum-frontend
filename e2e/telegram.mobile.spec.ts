import { test, expect } from '@playwright/test';
import { simularTelegram } from './support/telegram';

test('chega à tela do Telegram pela aba Mais', async ({ page }) => {
  await simularTelegram(page);

  await page.goto('/inicio');
  await page
    .getByRole('navigation', { name: 'Navegação principal' })
    .getByRole('link', { name: 'Mais' })
    .click();
  await page
    .getByRole('navigation', { name: 'Mais opções' })
    .getByRole('link', { name: 'Telegram' })
    .click();

  await expect(page).toHaveURL(/\/mais\/telegram/);
  await expect(page.getByRole('button', { name: 'Conectar' })).toBeVisible();
});
