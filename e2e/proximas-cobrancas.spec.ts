import { test, expect } from '@playwright/test';
import { cadastrarELogar } from './support/session';
import {
  AVISO_SALVOS,
  HOJE_DA_SPEC,
  MENSAGEM_VAZIO,
  TITULO_ERRO,
  aba,
  abrirComDadosSalvos,
  botaoTentar,
  conferirLayout,
  criarContaMensal,
  dataBr,
  daquiA,
  escolher,
  esperarDadosNoAparelho,
  esperarErro,
  esperarTotais,
  esperarVazio,
  lista,
  portao,
  prepararEstado,
  quadro,
  semRolagemHorizontal,
  simularCobrancas,
  type Estado,
} from './support/proximas-cobrancas';

test.use({ viewport: { width: 1280, height: 800 }, timezoneId: 'America/Sao_Paulo' });

const CINQUENTA = { descricao: 'Streaming', valor: 50, data: '2026-04-15' };
const TRINTA = { descricao: 'Academia', valor: 30, data: '2026-04-22' };

test.describe('com a API real', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test.beforeEach(async ({ page }) => {
    await cadastrarELogar(page);
  });

  /** Equivalem às cobranças de 15/04 e 22/04 da spec (hoje + 5 e hoje + 12). */
  async function duasContas(page: import('@playwright/test').Page) {
    const primeira = { descricao: 'Streaming', valor: 50, data: daquiA(5) };
    const segunda = { descricao: 'Academia', valor: 30, data: daquiA(12) };
    await criarContaMensal(page.request, primeira);
    await criarContaMensal(page.request, segunda);
    return { primeira, segunda };
  }

  test('CEN-001 prazo inicial é 7 dias e só a cobrança dentro dele aparece', async ({ page }) => {
    const { primeira } = await duasContas(page);
    await page.goto('/recorrentes');

    await expect(aba(page, 7)).toHaveAttribute('aria-selected', 'true');
    await esperarTotais(page, '1 cobrança', 'R$ 50,00');
    const itens = quadro(page).getByRole('listitem');
    await expect(itens).toHaveCount(1);
    await expect(itens).toContainText('Streaming');
    await expect(itens).toContainText(dataBr(primeira.data));
  });

  test('CEN-002 troca para 15 dias mostra as duas cobranças e o total de R$ 80,00', async ({
    page,
  }) => {
    const { primeira, segunda } = await duasContas(page);
    await page.goto('/recorrentes');
    await esperarTotais(page, '1 cobrança', 'R$ 50,00');

    await escolher(page, 15);

    await esperarTotais(page, '2 cobranças', 'R$ 80,00');
    const itens = quadro(page).getByRole('listitem');
    await expect(itens).toHaveCount(2);
    await expect(itens.nth(0)).toContainText(dataBr(primeira.data));
    await expect(itens.nth(1)).toContainText(dataBr(segunda.data));
  });

  test('CEN-012 total somado pela API aparece na tela como 3 cobranças e R$ 215,05', async ({
    page,
  }) => {
    await criarContaMensal(page.request, { descricao: 'Streaming', valor: 39.9, data: daquiA(1) });
    await criarContaMensal(page.request, { descricao: 'Academia', valor: 55.1, data: daquiA(3) });
    await criarContaMensal(page.request, { descricao: 'Internet', valor: 120.05, data: daquiA(6) });

    await page.goto('/recorrentes');

    await esperarTotais(page, '3 cobranças', 'R$ 215,05');
    await expect(quadro(page).getByRole('listitem')).toHaveCount(3);
  });

  test('CEN-015 sem cobrança em 7 dias mostra zeros e a mensagem; em 30 dias mostra a cobrança', async ({
    page,
  }) => {
    await criarContaMensal(page.request, { descricao: 'Streaming', valor: 50, data: daquiA(25) });
    await page.goto('/recorrentes');

    await expect(aba(page, 7)).toHaveAttribute('aria-selected', 'true');
    await esperarVazio(page);

    await escolher(page, 30);
    await esperarTotais(page, '1 cobrança', 'R$ 50,00');
    await expect(quadro(page).getByRole('listitem')).toHaveCount(1);
    await expect(quadro(page).getByText(MENSAGEM_VAZIO)).toHaveCount(0);
  });

  test('CEN-016 usuário sem contas recorrentes vê o quadro com a mensagem em 30 dias', async ({
    page,
  }) => {
    await page.goto('/recorrentes');
    await escolher(page, 30);

    await esperarVazio(page);
    await expect(quadro(page).getByText(MENSAGEM_VAZIO)).toContainText('30 dias');
  });

  test('CEN-022 só o quadro falha e a lista de contas recorrentes aparece normalmente', async ({
    page,
  }) => {
    await criarContaMensal(page.request, { descricao: 'Aluguel CEN22', valor: 50, data: daquiA(2) });
    await simularCobrancas(page, () => 'falha');

    await page.goto('/recorrentes');

    await esperarErro(page);
    await expect(page.getByRole('cell', { name: 'Aluguel CEN22' })).toBeVisible();
    await expect(page.getByText(TITULO_ERRO)).toHaveCount(1);
  });

  test('CEN-024 no computador, 15 dias mostra o prazo, 2 cobranças e R$ 80,00', async ({ page }) => {
    await duasContas(page);
    await page.goto('/recorrentes');

    await escolher(page, 15);

    await esperarTotais(page, '2 cobranças', 'R$ 80,00');
    await expect(aba(page, 7)).toHaveAttribute('aria-selected', 'false');
    await semRolagemHorizontal(page);
  });
});

test.describe('com a consulta simulada', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(HOJE_DA_SPEC);
  });

  const porPrazo = (dias: number) => ({
    corpo: lista(dias === 7 ? [CINQUENTA] : [CINQUENTA, TRINTA]),
  });

  test('CEN-003 o prazo escolhido não é lembrado ao sair e voltar para Recorrentes', async ({
    page,
  }) => {
    await simularCobrancas(page, porPrazo);
    await page.goto('/recorrentes');
    await escolher(page, 30);
    await esperarTotais(page, '2 cobranças', 'R$ 80,00');

    await page.getByRole('link', { name: 'Início', exact: true }).click();
    await expect(page).toHaveURL(/\/inicio/);
    await page.getByRole('link', { name: 'Recorrentes', exact: true }).click();
    await expect(page).toHaveURL(/\/recorrentes/);

    await expect(aba(page, 7)).toHaveAttribute('aria-selected', 'true');
    await esperarTotais(page, '1 cobrança', 'R$ 50,00');
  });

  test('CEN-004 consulta do novo prazo em andamento mostra carregamento e não os valores anteriores', async ({
    page,
  }) => {
    const trintaDias = portao();
    await simularCobrancas(page, async (dias) => {
      if (dias === 30) await trintaDias.aberto;
      return porPrazo(dias);
    });
    await page.goto('/recorrentes');
    await esperarTotais(page, '1 cobrança', 'R$ 50,00');

    await escolher(page, 30);

    await expect(quadro(page)).toHaveAttribute('aria-busy', 'true');
    await expect(quadro(page)).not.toContainText('1 cobrança');
    await expect(quadro(page)).not.toContainText('R$');
    await expect(quadro(page).getByRole('listitem')).toHaveCount(0);

    trintaDias.abrir();
    await esperarTotais(page, '2 cobranças', 'R$ 80,00');
    await expect(quadro(page)).toHaveAttribute('aria-busy', 'false');
  });

  test('CEN-013 a tela usa a quantidade e o total informados pela API', async ({ page }) => {
    await simularCobrancas(page, () => ({
      corpo: { ...lista([{ ...CINQUENTA, valor: 10 }]), quantidade: 4, total: 99.99 },
    }));

    await page.goto('/recorrentes');

    await esperarTotais(page, '4 cobranças', 'R$ 99,99');
    await expect(quadro(page).getByRole('listitem')).toHaveCount(1);
  });

  test('CEN-017 falha sem dados salvos mostra erro e "Tentar novamente", sem totais nem lista vazia', async ({
    page,
  }) => {
    await simularCobrancas(page, () => 'falha');

    await page.goto('/recorrentes');

    await esperarErro(page);
    await expect(botaoTentar(page)).toBeEnabled();
    for (const dias of [7, 15, 30]) await expect(aba(page, dias)).toBeEnabled();
  });

  test('CEN-018 nova tentativa com sucesso remove o erro e mantém o prazo de 15 dias', async ({
    page,
  }) => {
    const api = await simularCobrancas(page, () => 'falha');
    await page.goto('/recorrentes');
    await escolher(page, 15);
    await esperarErro(page);
    await expect(botaoTentar(page)).toBeEnabled();

    api.responder = porPrazo;
    await botaoTentar(page).click();

    await esperarTotais(page, '2 cobranças', 'R$ 80,00');
    await expect(quadro(page).getByText(TITULO_ERRO)).toHaveCount(0);
    await expect(botaoTentar(page)).toHaveCount(0);
    await expect(aba(page, 15)).toHaveAttribute('aria-selected', 'true');
    expect(api.pedidos.at(-1)).toBe(15);
  });

  test('CEN-019 nova tentativa que falha mantém o erro e libera "Tentar novamente"', async ({
    page,
  }) => {
    const api = await simularCobrancas(page, () => 'falha');
    await page.goto('/recorrentes');
    await esperarErro(page);
    await expect(botaoTentar(page)).toBeEnabled();

    const tentativa = portao();
    api.responder = async () => {
      await tentativa.aberto;
      return 'falha';
    };
    const antes = api.pedidos.length;
    await botaoTentar(page).click();

    await expect.poll(() => api.pedidos.length).toBeGreaterThan(antes);
    await expect(botaoTentar(page)).toBeDisabled();
    await esperarErro(page);

    tentativa.abrir();
    await expect(botaoTentar(page)).toBeEnabled();
    await esperarErro(page);
  });

  test('CEN-020 falha com dados salvos do mesmo prazo mostra os dados e o aviso de 10/04 09:30', async ({
    page,
  }) => {
    await abrirComDadosSalvos(page, [CINQUENTA]);

    await expect(quadro(page).getByText(AVISO_SALVOS)).toContainText(/10\/04.*09:30/);
    await esperarTotais(page, '1 cobrança', 'R$ 50,00');
    await expect(quadro(page).getByRole('listitem')).toHaveCount(1);
    await expect(botaoTentar(page)).toBeVisible();
    await expect(quadro(page).getByText(TITULO_ERRO)).toHaveCount(0);
  });

  test('CEN-021 com dados salvos só de 7 dias, a falha em 30 dias mostra o erro e não os dados', async ({
    page,
  }) => {
    const api = await simularCobrancas(page, porPrazo);
    await page.goto('/recorrentes');
    await esperarTotais(page, '1 cobrança', 'R$ 50,00');
    await esperarDadosNoAparelho(page);

    api.responder = () => 'falha';
    await escolher(page, 30);

    await esperarErro(page);
    await expect(quadro(page)).not.toContainText('Streaming');
    await expect(quadro(page).getByText(AVISO_SALVOS)).toHaveCount(0);
  });

  test('CEN-005 lista longa rola dentro do quadro, com selo "Hoje" (ux: lista)', async ({
    page,
  }) => {
    await prepararEstado(page, 'lista');

    const itens = quadro(page).getByRole('listitem');
    await expect(itens).toHaveCount(5);
    await expect(quadro(page).getByText('Hoje', { exact: true })).toHaveCount(1);
    await expect(itens.first()).toContainText('Hoje');
    const rolagem = await quadro(page)
      .getByRole('list')
      .evaluate((el) => ({ visivel: el.clientHeight, conteudo: el.scrollHeight }));
    expect(rolagem.visivel).toBeLessThanOrEqual(256);
    expect(rolagem.conteudo).toBeGreaterThan(rolagem.visivel);
  });
});

test.describe('estados desenhados em 1440 px', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  const ESTADOS: [string, Estado][] = [
    ['CEN-012', 'preenchido'],
    ['CEN-005', 'lista'],
    ['CEN-004', 'carregando'],
    ['CEN-017', 'erro'],
    ['CEN-015', 'vazio'],
    ['CEN-020', 'dados-salvos'],
  ];
  for (const [cenario, estado] of ESTADOS) {
    test(`${cenario} estado ${estado} em 1440 px sem rolagem horizontal`, async ({ page }) => {
      await prepararEstado(page, estado);
      await conferirLayout(page, estado);
    });
  }
});
