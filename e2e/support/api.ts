import type { APIRequestContext } from '@playwright/test';

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8081';

export function competenciaAtual(): string {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
}

/** Cabeçalho CSRF da sessão do contexto; vazio se a API ainda não tiver o endpoint. */
async function cabecalhoCsrf(request: APIRequestContext): Promise<Record<string, string>> {
  const resposta = await request.get(`${API_URL}/api/v1/auth/csrf`);
  if (!resposta.ok()) return {};
  const { headerName, token } = await resposta.json();
  return { [headerName]: token };
}

async function criarViaApi(request: APIRequestContext, recurso: string, data: object) {
  const resposta = await request.post(`${API_URL}/api/v1/${recurso}`, {
    headers: await cabecalhoCsrf(request),
    data: { competencia: competenciaAtual(), ...data },
  });
  if (!resposta.ok()) {
    throw new Error(`Falha ao criar ${recurso} via API: ${resposta.status()} ${await resposta.text()}`);
  }
}

/** Cria dados de apoio direto na API, usando a sessão do contexto de teste. */
export async function criarDespesaViaApi(
  request: APIRequestContext,
  dados: { descricao: string; valor: number; status: 'PENDENTE' | 'AGENDADA' | 'PAGA' }
) {
  await criarViaApi(request, 'despesas', { categoria: 'OUTROS', ...dados });
}

export async function criarReceitaViaApi(
  request: APIRequestContext,
  dados: { descricao: string; valor: number }
) {
  await criarViaApi(request, 'receitas', { categoria: 'SALARIO', ...dados });
}
