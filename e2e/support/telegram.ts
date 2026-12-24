import type { Page, Route } from '@playwright/test';

interface Vinculo {
  disponivel: boolean;
  conectado: boolean;
  conectadoEm: string | null;
}

export const LINK_DE_TESTE = 'https://t.me/pactum_financas_bot?start=codigo-de-teste';

/** Os e2e não falam com o Telegram: as respostas da API para essa tela são simuladas. */
export async function simularTelegram(page: Page, inicial: Partial<Vinculo> = {}) {
  const vinculo: Vinculo = { disponivel: true, conectado: false, conectadoEm: null, ...inicial };

  await page.route('**/api/v1/telegram/**', async (route: Route) => {
    const request = route.request();
    const cors = {
      'Access-Control-Allow-Origin': (await request.headerValue('origin')) ?? '*',
      'Access-Control-Allow-Credentials': 'true',
    };
    const metodo = request.method();

    if (metodo === 'POST') {
      const expiraEm = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      return route.fulfill({ status: 201, headers: cors, json: { url: LINK_DE_TESTE, expiraEm } });
    }
    if (metodo === 'DELETE') {
      Object.assign(vinculo, { conectado: false, conectadoEm: null });
      return route.fulfill({ status: 204, headers: cors });
    }
    return route.fulfill({ headers: cors, json: vinculo });
  });

  return {
    /** O que o bot faria ao receber o /start. */
    concluirConexao() {
      Object.assign(vinculo, { conectado: true, conectadoEm: new Date().toISOString() });
    },
  };
}
