import { test, expect, type Page } from '@playwright/test';
import { criarReceitaViaApi } from './support/api';
import { cadastrarELogar } from './support/session';
import { SENHA_TESTE, uniqueText } from './support/unique';
import { LoginPage } from './pages/LoginPage';

test.use({ storageState: { cookies: [], origins: [] } });

const ME = '**/api/v1/auth/me';
const valorVisivel = (page: Page) => page.getByText('R$').filter({ visible: true });

/** Abre o Início com uma receita e espera os dados ficarem guardados no aparelho. */
async function guardarDados(page: Page) {
  const email = await cadastrarELogar(page, 'Usuário Abertura');
  await criarReceitaViaApi(page.request, { descricao: uniqueText('Salário'), valor: 4321 });
  // O cache de antes da receita vale por 1 min: descarta até a página buscar o valor novo.
  await expect(async () => {
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('pactum-query-cache') ?? ''))
      .toContain('4321');
  }).toPass();
  return email;
}

test('menu aparece e as buscas começam antes da resposta da sessão, sem mostrar valores', async ({
  page,
}) => {
  await guardarDados(page);

  let liberar = () => {};
  const espera = new Promise<void>((resolve) => (liberar = resolve));
  await page.route(ME, async (route) => {
    await espera;
    await route.continue();
  });

  // Outro mês, para a busca não ser atendida pelos dados guardados.
  const busca = page.waitForResponse((r) => r.url().includes('/api/v1/resumo?competencia=2026-02'));
  await page.goto('/inicio?competencia=2026-02');
  await busca;
  await expect(page.getByRole('link', { name: 'Lançamentos' }).first()).toBeVisible();
  await expect(valorVisivel(page)).toHaveCount(0);

  liberar();
  await expect(valorVisivel(page).first()).toBeVisible();
});

test('sessão expirada não mostra dados guardados e volta à página pretendida', async ({ page }) => {
  const email = await guardarDados(page);

  // Observa cada quadro: um valor visível por um instante também reprova.
  await page.addInitScript(() => {
    const observar = () => {
      if (document.body?.innerText.includes('R$')) sessionStorage.setItem('viu-valor', '1');
      requestAnimationFrame(observar);
    };
    observar();
  });
  await page.goto('/inicio');
  await expect(valorVisivel(page).first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('viu-valor'))).toBe('1');
  await page.evaluate(() => sessionStorage.removeItem('viu-valor'));
  await page.goto('/login');
  await page.evaluate(() => sessionStorage.removeItem('viu-valor'));

  await page.context().clearCookies();
  await page.goto('/lancamentos?tipo=receita');
  await expect(page).toHaveURL(/\/login\?redirect=%2Flancamentos%3Ftipo%3Dreceita$/);
  expect(await page.evaluate(() => sessionStorage.getItem('viu-valor'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('pactum-query-cache') ?? '')).not.toContain('4321');

  await new LoginPage(page).login(email, SENHA_TESTE);
  await expect(page).toHaveURL(/\/lancamentos\?tipo=receita$/);
});

test('resposta 401 atrasada não recarrega o login nem perde o destino', async ({ page }) => {
  let liberar = () => {};
  const espera = new Promise<void>((resolve) => (liberar = resolve));
  await page.route('**/api/v1/receitas?**', async (route) => {
    await espera;
    await route.fulfill({
      status: 401,
      headers: {
        'Access-Control-Allow-Origin': new URL(page.url()).origin,
        'Access-Control-Allow-Credentials': 'true',
      },
      json: {},
    });
  });

  await page.goto('/lancamentos?tipo=receita');
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await page.getByLabel('Email').fill('digitando@exemplo.com');
  const resposta = page.waitForResponse('**/api/v1/receitas?**').catch(() => null);
  liberar();
  await Promise.race([resposta, page.waitForTimeout(3000)]);
  await expect(page).toHaveURL(/\/login\?redirect=%2Flancamentos%3Ftipo%3Dreceita$/);
  await expect(page.getByLabel('Email')).toHaveValue('digitando@exemplo.com');
});

test('páginas abrem sem erro no console e o gráfico do Início aparece', async ({ page }) => {
  await guardarDados(page);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => {
    // Mês sem meta definida responde 404 por contrato.
    const url = m.location().url;
    if (m.type() === 'error' && !/\/metas-economia\/\d{4}-\d{2}$/.test(url)) erros.push(`${m.text()} ${url}`);
  });

  await page.goto('/inicio');
  await expect(page.locator('#evolucao svg.recharts-surface').first()).toBeVisible();
  for (const rota of ['/lancamentos', '/recorrentes', '/mais/patrimonio', '/resumo']) {
    await page.goto(rota);
    await expect(page.getByRole('link', { name: 'Lançamentos' }).first()).toBeVisible();
    await page.waitForLoadState('networkidle');
  }
  expect(erros).toEqual([]);
});
