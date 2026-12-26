import { expect, type APIRequestContext, type Page, type Request } from '@playwright/test';
import { cadastrarELogar } from './session';

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8081';

export const PASSADA = '2000-01-10';
export const FUTURA = '2100-12-31';
export const PADRAO_PATTERN = '**/api/v1/despesas/vencimento-padrao*';

/** Hoje no fuso usado pela API para decidir se está vencida. */
export function hojeEmSaoPaulo(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

export interface DespesaApi {
  id: string;
  descricao: string;
  status: string;
  dataVencimento: string;
  vencimentoAutomatico: boolean;
}

export async function listarDespesas(
  request: APIRequestContext,
  competencia: string
): Promise<DespesaApi[]> {
  const resposta = await request.get(`${API_URL}/api/v1/despesas?competencia=${competencia}`);
  expect(resposta.status()).toBe(200);
  return (await resposta.json()).despesas;
}

export async function despesaGravada(
  request: APIRequestContext,
  competencia: string,
  descricao: string
) {
  const despesa = (await listarDespesas(request, competencia)).find((d) => d.descricao === descricao);
  expect(despesa, `despesa "${descricao}" em ${competencia}`).toBeDefined();
  return {
    vence: despesa!.dataVencimento,
    automatico: despesa!.vencimentoAutomatico,
  };
}

async function csrf(request: APIRequestContext): Promise<Record<string, string>> {
  const { headerName, token } = await (await request.get(`${API_URL}/api/v1/auth/csrf`)).json();
  return { [headerName]: token };
}

export async function gerarMesViaApi(request: APIRequestContext, competencia: string) {
  const resposta = await request.post(
    `${API_URL}/api/v1/contas-recorrentes/gerar?competencia=${competencia}`,
    { headers: await csrf(request) }
  );
  expect(resposta.ok()).toBe(true);
}

/** Usuário próprio; o cache salvo no login não conhece o que o teste cria pela API. */
export async function usuarioNovo(page: Page) {
  await cadastrarELogar(page, 'Usuário Vencimento');
  await page.addInitScript(() => window.localStorage.removeItem('pactum-query-cache'));
}

/** Guarda os corpos dos POST e PUT de despesa enviados pela tela. */
export function corposEnviados(page: Page) {
  const corpos: Record<string, unknown>[] = [];
  page.on('request', (r: Request) => {
    if (['POST', 'PUT'].includes(r.method()) && /\/api\/v1\/despesas(\/[^/]+)?$/.test(r.url())) {
      corpos.push(r.postDataJSON());
    }
  });
  return corpos;
}

/** Segura as consultas do padrão até `liberar()`. */
export async function segurarPadrao(page: Page) {
  let liberar!: () => void;
  const liberado = new Promise<void>((resolve) => (liberar = resolve));
  await page.route(PADRAO_PATTERN, async (route) => {
    await liberado;
    await route.continue().catch(() => {});
  });
  return () => liberar();
}

/** Simula a resposta da lista sem os campos novos, como um cache antigo. */
export async function listaSemCamposNovos(page: Page) {
  await page.route('**/api/v1/despesas?*', async (route) => {
    const resposta = await route.fetch();
    const corpo = await resposta.json();
    for (const despesa of corpo.despesas) {
      delete despesa.dataVencimento;
      delete despesa.vencida;
      delete despesa.vencimentoAutomatico;
    }
    await route.fulfill({ response: resposta, json: corpo });
  });
}
