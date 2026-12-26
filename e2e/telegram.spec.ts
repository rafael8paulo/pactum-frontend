import { test, expect } from '@playwright/test';
import { LINK_DE_TESTE, simularTelegram } from './support/telegram';

test('conecta pelo link e desconecta', async ({ page }) => {
  const telegram = await simularTelegram(page);

  await page.goto('/inicio');
  await page.getByRole('link', { name: 'Telegram' }).click();
  await expect(page.getByRole('heading', { name: 'Telegram', level: 1 })).toBeVisible();
  await expect(page.getByText('Telegram não conectado')).toBeVisible();

  await page.getByRole('button', { name: 'Conectar' }).click();
  await expect(page.getByText('Aguardando a conexão')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir no Telegram' })).toHaveAttribute(
    'href',
    LINK_DE_TESTE
  );

  // Volta do Telegram: a tela se atualiza quando a janela recupera o foco.
  telegram.concluirConexao();
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByText('Telegram conectado')).toBeVisible();

  await page.getByRole('button', { name: 'Desconectar' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Desconectar' }).click();
  await expect(page.getByText('Telegram não conectado')).toBeVisible();
});

test('sem bot configurado informa a indisponibilidade e não oferece conectar', async ({ page }) => {
  await simularTelegram(page, { disponivel: false });

  await page.goto('/mais/telegram');

  await expect(page.getByText('Integração indisponível')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Conectar' })).toHaveCount(0);
});

test('a tela informa os avisos de contas a vencer, antes e depois de conectar', async ({ page }) => {
  const telegram = await simularTelegram(page);
  await page.goto('/mais/telegram');
  await expect(page.getByText('Telegram não conectado')).toBeVisible();
  const conteudo = page.getByRole('main');
  await expect(conteudo).toContainText('meta');
  await expect(conteudo).toContainText('contas a vencer');
  await expect(conteudo).toContainText(/descrições.*valores.*passam pelos servidores do Telegram/);

  telegram.concluirConexao();
  await page.reload();
  await expect(page.getByText('Telegram conectado')).toBeVisible();
  await expect(conteudo).toContainText(/meta.*contas a vencer/);
  await expect(conteudo).toContainText(/descrições.*valores.*passam pelo Telegram/);
});
