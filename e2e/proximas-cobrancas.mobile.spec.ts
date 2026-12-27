import { test, expect } from '@playwright/test';
import { cadastrarELogar } from './support/session';
import {
  HOJE_DA_SPEC,
  aba,
  botaoTentar,
  conferirLayout,
  criarContaMensal,
  daquiA,
  escolher,
  esperarErro,
  esperarTotais,
  esperarVazio,
  lista,
  prepararEstado,
  quadro,
  semRolagemHorizontal,
  simularCobrancas,
  type Estado,
} from './support/proximas-cobrancas';

test.use({ viewport: { width: 375, height: 812 }, timezoneId: 'America/Sao_Paulo' });

test.describe('com a API real', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('CEN-023 no celular (375 px), 15 dias mostra 2 cobranças e R$ 80,00 sem rolagem horizontal', async ({
    page,
  }) => {
    await cadastrarELogar(page);
    // Descrição longa, sem espaços: é o que primeiro empurraria a largura.
    await criarContaMensal(page.request, {
      descricao: 'AssinaturaDeStreamingComNomeMuitoLongoParaNaoCaberNaTela',
      valor: 50,
      data: daquiA(5),
    });
    await criarContaMensal(page.request, { descricao: 'Academia', valor: 30, data: daquiA(12) });
    await page.goto('/recorrentes');
    await esperarTotais(page, '1 cobrança', 'R$ 50,00');

    await escolher(page, 15);

    await expect(aba(page, 15)).toHaveAttribute('aria-selected', 'true');
    await esperarTotais(page, '2 cobranças', 'R$ 80,00');
    await expect(quadro(page).getByRole('listitem')).toHaveCount(2);
    await semRolagemHorizontal(page);
    // O valor continua inteiro dentro da tela: quem encurta é a descrição.
    const valor = quadro(page).getByRole('listitem').first().getByText('R$ 50,00');
    const caixa = (await valor.boundingBox())!;
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(375);
  });
});

test.describe('com a consulta simulada', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(HOJE_DA_SPEC);
  });

  test('CEN-025 no celular, lista vazia mantém o quadro e a falha mostra erro e "Tentar novamente"', async ({
    page,
  }) => {
    const api = await simularCobrancas(page, () => ({ corpo: lista([]) }));
    await page.goto('/recorrentes');

    await expect(quadro(page)).toBeVisible();
    for (const dias of [7, 15, 30]) await expect(aba(page, dias)).toBeVisible();
    await esperarVazio(page);
    await semRolagemHorizontal(page);

    api.responder = () => 'falha';
    await escolher(page, 15);

    await esperarErro(page);
    await expect(botaoTentar(page)).toBeEnabled();
    await semRolagemHorizontal(page);
  });
});

const ESTADOS: [string, Estado][] = [
  ['CEN-023', 'preenchido'],
  ['CEN-005', 'lista'],
  ['CEN-004', 'carregando'],
  ['CEN-025', 'erro'],
  ['CEN-025', 'vazio'],
  ['CEN-020', 'dados-salvos'],
];

for (const largura of [375, 390]) {
  test.describe(`estados desenhados em ${largura} px`, () => {
    test.use({ viewport: { width: largura, height: 844 } });

    for (const [cenario, estado] of ESTADOS) {
      test(`${cenario} estado ${estado} em ${largura} px sem rolagem horizontal`, async ({
        page,
      }) => {
        await prepararEstado(page, estado);
        await conferirLayout(page, estado);
      });
    }
  });
}
