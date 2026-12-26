import { expect, type APIRequestContext, type Page, type Route } from '@playwright/test';

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8081';
const PADRAO = '**/api/v1/contas-recorrentes/proximas-cobrancas*';

/** Meio-dia de 10/04/2026, o "hoje" da spec. */
export const HOJE_DA_SPEC = new Date('2026-04-10T12:00:00-03:00');

export const MENSAGEM_VAZIO = /nenhuma cobrança prevista/i;
export const AVISO_SALVOS = /dados salvos em/i;
export const TITULO_ERRO = 'Não foi possível carregar';

export const quadro = (page: Page) => page.getByRole('region', { name: 'Próximas cobranças' });

export const aba = (page: Page, dias: number) =>
  quadro(page)
    .getByRole('tablist', { name: 'Prazo' })
    .getByRole('tab', { name: `${dias} dias` });

export const botaoTentar = (page: Page) =>
  quadro(page).getByRole('button', { name: 'Tentar novamente' });

export async function escolher(page: Page, dias: number) {
  await aba(page, dias).click();
  await expect(aba(page, dias)).toHaveAttribute('aria-selected', 'true');
}

export async function esperarTotais(page: Page, quantidade: string, total: string) {
  await expect(quadro(page).getByText(quantidade, { exact: true })).toBeVisible();
  await expect(quadro(page).getByText(total, { exact: true }).first()).toBeVisible();
}

export async function esperarVazio(page: Page) {
  await esperarTotais(page, '0 cobranças', 'R$ 0,00');
  await expect(quadro(page).getByText(MENSAGEM_VAZIO)).toBeVisible();
  await expect(quadro(page).getByRole('listitem')).toHaveCount(0);
}

/** Erro sem dados do prazo: nada de quantidade, total, lista ou mensagem de vazio. */
export async function esperarErro(page: Page) {
  const cartao = quadro(page);
  await expect(cartao.getByText(TITULO_ERRO)).toBeVisible();
  await expect(botaoTentar(page)).toBeVisible();
  await expect(cartao.getByText(MENSAGEM_VAZIO)).toHaveCount(0);
  await expect(cartao).not.toContainText(/\d+\s+cobranças?\b/);
  await expect(cartao).not.toContainText('R$');
  await expect(cartao.getByRole('listitem')).toHaveCount(0);
}

export interface Cobranca {
  descricao: string;
  valor: number;
  /** aaaa-mm-dd */
  data: string;
}

export function lista(cobrancas: Cobranca[]) {
  const centavos = cobrancas.reduce((soma, c) => soma + Math.round(c.valor * 100), 0);
  return {
    proximasCobrancas: cobrancas.map((c) => ({
      contaRecorrenteId: `00000000-0000-4000-8000-${Buffer.from(c.descricao).toString('hex').padEnd(12, '0').slice(-12)}`,
      descricao: c.descricao,
      valorPadrao: c.valor,
      formaPagamentoId: null,
      proximaCobranca: c.data,
    })),
    quantidade: cobrancas.length,
    total: centavos / 100,
  };
}

export type Resposta = { corpo: object } | 'falha';

export function portao() {
  let abrir!: () => void;
  const aberto = new Promise<void>((resolve) => (abrir = resolve));
  return { aberto, abrir };
}

/**
 * Substitui só a consulta de próximas cobranças. `responder` pode ser trocado durante o teste e
 * `pedidos` guarda o `dias` de cada chamada.
 */
export async function simularCobrancas(
  page: Page,
  inicial: (dias: number) => Resposta | Promise<Resposta>
) {
  const controle = { responder: inicial, pedidos: [] as number[] };

  await page.route(PADRAO, async (route: Route) => {
    const request = route.request();
    const dias = Number(new URL(request.url()).searchParams.get('dias') ?? 7);
    controle.pedidos.push(dias);
    const resposta = await controle.responder(dias);
    const headers = {
      'Access-Control-Allow-Origin': (await request.headerValue('origin')) ?? '*',
      'Access-Control-Allow-Credentials': 'true',
    };
    if (resposta === 'falha') {
      return route.fulfill({
        status: 500,
        headers,
        json: { status: 500, message: 'Erro interno do servidor' },
      });
    }
    return route.fulfill({ headers, json: resposta.corpo });
  });

  return controle;
}

/** Só consultas com sucesso são salvas no aparelho, com um pequeno atraso. */
export async function esperarDadosNoAparelho(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window.localStorage.getItem('pactum-query-cache') ?? '').includes('proximas-cobrancas')
      )
    )
    .toBe(true);
}

/** CEN-020: obtém os dados às 09:30, reabre a tela às 09:35 com a consulta falhando. */
export async function abrirComDadosSalvos(page: Page, cobrancas: Cobranca[]) {
  await page.clock.setFixedTime(new Date('2026-04-10T09:30:00-03:00'));
  const api = await simularCobrancas(page, () => ({ corpo: lista(cobrancas) }));
  await page.goto('/recorrentes');
  await expect(quadro(page).getByRole('listitem')).toHaveCount(cobrancas.length);
  await esperarDadosNoAparelho(page);

  api.responder = () => 'falha';
  await page.clock.setFixedTime(new Date('2026-04-10T09:35:00-03:00'));
  await page.reload();
  return api;
}

export async function semRolagemHorizontal(page: Page) {
  const largura = page.viewportSize()!.width;
  const medidas = await page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    corpo: document.body.scrollWidth,
  }));
  expect(medidas.documento, 'largura do documento').toBeLessThanOrEqual(largura);
  expect(medidas.corpo, 'largura do corpo').toBeLessThanOrEqual(largura);

  const caixa = (await quadro(page).boundingBox())!;
  expect(caixa.x).toBeGreaterThanOrEqual(0);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(largura);
  const sobra = await quadro(page).evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(sobra, 'conteúdo do quadro além da borda').toBeLessThanOrEqual(0);
}

export type Estado = 'preenchido' | 'lista' | 'carregando' | 'erro' | 'vazio' | 'dados-salvos';

const PREENCHIDO: Cobranca[] = [
  { descricao: 'Streaming', valor: 39.9, data: '2026-04-11' },
  { descricao: 'Academia', valor: 55.1, data: '2026-04-13' },
  { descricao: 'Internet', valor: 120.05, data: '2026-04-16' },
];

const SEMANAL: Cobranca[] = ['04-10', '04-17', '04-24', '05-01', '05-08'].map((dia) => ({
  descricao: 'Diarista',
  valor: 20,
  data: `2026-${dia}`,
}));

/** Leva o quadro a cada estado desenhado em ux/, com os dados dos desenhos. */
export async function prepararEstado(page: Page, estado: Estado) {
  if (estado === 'dados-salvos') {
    await abrirComDadosSalvos(page, PREENCHIDO);
    await expect(quadro(page).getByText(AVISO_SALVOS)).toBeVisible();
    return;
  }
  await page.clock.setFixedTime(HOJE_DA_SPEC);
  const nunca = portao();
  await simularCobrancas(page, async (dias) => {
    if (estado === 'erro') return 'falha';
    if (estado === 'vazio') return { corpo: lista([]) };
    if (dias === 30 && estado === 'carregando') await nunca.aberto;
    return { corpo: lista(dias === 30 ? SEMANAL : PREENCHIDO) };
  });
  await page.goto('/recorrentes');

  if (estado === 'preenchido') await esperarTotais(page, '3 cobranças', 'R$ 215,05');
  if (estado === 'vazio') await esperarVazio(page);
  if (estado === 'erro') await esperarErro(page);
  if (estado === 'lista') {
    await escolher(page, 30);
    await esperarTotais(page, '5 cobranças', 'R$ 100,00');
  }
  if (estado === 'carregando') {
    await esperarTotais(page, '3 cobranças', 'R$ 215,05');
    await escolher(page, 30);
    await expect(quadro(page)).toHaveAttribute('aria-busy', 'true');
  }
}

/** Confere o layout e guarda a captura em test-results/ux, para comparar com os PNGs de ux/. */
export async function conferirLayout(page: Page, estado: Estado) {
  await semRolagemHorizontal(page);
  for (const dias of [7, 15, 30]) {
    const caixa = (await aba(page, dias).boundingBox())!;
    expect(caixa.height, `altura da opção ${dias} dias`).toBeGreaterThanOrEqual(44);
  }
  await page.screenshot({
    path: `test-results/ux/${estado}-${page.viewportSize()!.width}.png`,
    fullPage: true,
  });
}

// ---- API real: datas relativas a hoje, para não depender do dia da execução ----

/** Hoje (fuso da API) + `dias`, em aaaa-mm-dd. */
export function daquiA(dias: number): string {
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(
    new Date()
  );
  const data = new Date(`${hoje}T12:00:00Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

export const dataBr = (iso: string) => iso.split('-').reverse().join('/');

export async function criarContaMensal(
  request: APIRequestContext,
  { descricao, valor, data }: Cobranca
) {
  const csrf = await request.get(`${API_URL}/api/v1/auth/csrf`);
  expect(csrf.ok()).toBe(true);
  const { headerName, token } = await csrf.json();
  const resposta = await request.post(`${API_URL}/api/v1/contas-recorrentes`, {
    headers: { [headerName]: token },
    data: {
      descricao,
      valorPadrao: valor,
      categoria: 'OUTROS',
      frequencia: 'MENSAL',
      competenciaInicio: data.slice(0, 7),
      dataBaseCobranca: data,
    },
  });
  expect(resposta.status(), await resposta.text()).toBe(201);
}
