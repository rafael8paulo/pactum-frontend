import { test, expect, type Page } from '@playwright/test';
import { LancamentosPage } from './pages/LancamentosPage';
import { criarContaRecorrenteViaApi, criarDespesaViaApi, criarReceitaViaApi } from './support/api';
import {
  FUTURA,
  PADRAO_PATTERN,
  PASSADA,
  corposEnviados,
  despesaGravada,
  gerarMesViaApi,
  hojeEmSaoPaulo,
  listaSemCamposNovos,
  segurarPadrao,
  usuarioNovo,
} from './support/vencimento';

test.use({ storageState: { cookies: [], origins: [] }, viewport: { width: 1440, height: 900 } });

const MES = '2027-01';

async function abrirLista(page: Page, competencia = MES) {
  await page.goto(`/lancamentos?tipo=despesa&competencia=${competencia}`);
  await expect(page.getByRole('heading', { name: 'Lançamentos' })).toBeVisible();
}

async function abrirNova(page: Page, descricao: string) {
  await page.getByRole('button', { name: 'Novo lançamento' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Nova Despesa' });
  await dialogo.getByLabel('Descrição').fill(descricao);
  await dialogo.getByLabel('Valor (R$)').fill('100,00');
  return dialogo;
}

async function abrirEdicao(page: Page, descricao: string) {
  await new LancamentosPage(page).linha(descricao).getByRole('button', { name: 'Editar' }).click();
  return page.getByRole('dialog', { name: 'Editar Despesa' });
}

async function salvar(dialogo: ReturnType<Page['getByRole']>) {
  await dialogo.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialogo).toBeHidden();
}

function criar(
  page: Page,
  descricao: string,
  dados: { dataVencimento?: string; status?: 'PENDENTE' | 'AGENDADA' | 'PAGA'; valor?: number } = {}
) {
  return criarDespesaViaApi(page.request, {
    descricao,
    valor: 100,
    status: 'PENDENTE',
    competencia: MES,
    ...dados,
  });
}

test.beforeEach(async ({ page }) => usuarioNovo(page));

test('nova despesa vem com o padrão, acompanha a competência e não envia a data intocada', async ({
  page,
}) => {
  const corpos = corposEnviados(page);
  await abrirLista(page);
  const dialogo = await abrirNova(page, 'Intocada');
  const vencimento = dialogo.getByLabel('Vencimento');
  await expect(vencimento).toHaveValue('2027-01-08');

  await dialogo.getByLabel('Competência').fill('2027-02');
  await expect(vencimento).toHaveValue('2027-02-05');
  await dialogo.getByLabel('Competência').fill(MES);
  await expect(vencimento).toHaveValue('2027-01-08');
  await salvar(dialogo);

  expect(corpos).toHaveLength(1);
  expect(corpos[0]).not.toHaveProperty('dataVencimento');
  await expect(new LancamentosPage(page).linha('Intocada')).toContainText('08/01/2027');
  expect(await despesaGravada(page.request, MES, 'Intocada')).toEqual({
    vence: '2027-01-08',
    automatico: true,
  });
});

test('data alterada é mantida na troca de competência e gravada', async ({ page }) => {
  await abrirLista(page);
  const dialogo = await abrirNova(page, 'Escolhida');
  const vencimento = dialogo.getByLabel('Vencimento');
  await expect(vencimento).toHaveValue('2027-01-08');

  await vencimento.fill('2027-01-20');
  await dialogo.getByLabel('Competência').fill('2027-02');
  await expect(vencimento).toHaveValue('2027-01-20');
  await salvar(dialogo);

  expect(await despesaGravada(page.request, '2027-02', 'Escolhida')).toEqual({
    vence: '2027-01-20',
    automatico: false,
  });
});

test('salvar antes de o novo padrão chegar grava o padrão da nova competência', async ({ page }) => {
  const corpos = corposEnviados(page);
  await abrirLista(page);
  const dialogo = await abrirNova(page, 'Apressada');
  await expect(dialogo.getByLabel('Vencimento')).toHaveValue('2027-01-08');
  const liberar = await segurarPadrao(page);

  await dialogo.getByLabel('Competência').fill('2027-02');
  await salvar(dialogo);
  liberar();

  expect(corpos[0]).not.toHaveProperty('dataVencimento');
  expect(await despesaGravada(page.request, '2027-02', 'Apressada')).toEqual({
    vence: '2027-02-05',
    automatico: true,
  });
});

test('com o padrão indisponível a despesa é salva e a API define a data', async ({ page }) => {
  const corpos = corposEnviados(page);
  await page.route(PADRAO_PATTERN, (route) => route.abort());
  await abrirLista(page);
  const dialogo = await abrirNova(page, 'Sem padrão');
  await expect(dialogo.getByLabel('Vencimento')).toHaveValue('');
  await salvar(dialogo);

  expect(corpos[0]).not.toHaveProperty('dataVencimento');
  expect(await despesaGravada(page.request, MES, 'Sem padrão')).toEqual({
    vence: '2027-01-08',
    automatico: true,
  });
});

test('campo apagado não envia texto vazio', async ({ page }) => {
  const corpos = corposEnviados(page);
  await abrirLista(page);
  const dialogo = await abrirNova(page, 'Em branco');
  const vencimento = dialogo.getByLabel('Vencimento');
  await expect(vencimento).toHaveValue('2027-01-08');
  await vencimento.fill('');
  await salvar(dialogo);

  expect(corpos[0]).not.toHaveProperty('dataVencimento');
  expect((await despesaGravada(page.request, MES, 'Em branco')).vence).toBe('2027-01-08');
});

test('data fora do intervalo mostra a mensagem da API e nada é gravado', async ({ page }) => {
  await abrirLista(page);
  const dialogo = await abrirNova(page, 'Antiga demais');
  const vencimento = dialogo.getByLabel('Vencimento');
  await expect(vencimento).toHaveValue('2027-01-08');
  await vencimento.fill('1999-12-31');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();

  await expect(
    page.getByText('O vencimento deve estar entre 01/01/2000 e 31/12/2100').first()
  ).toBeVisible();
  await expect(dialogo).toBeVisible();
  await expect(new LancamentosPage(page).linha('Antiga demais')).toHaveCount(0);
});

test('edição com data automática mostra e grava o padrão da nova competência', async ({ page }) => {
  await criar(page, 'Automática');
  const corpos = corposEnviados(page);
  await abrirLista(page);
  const dialogo = await abrirEdicao(page, 'Automática');
  await expect(dialogo.getByLabel('Vencimento')).toHaveValue('2027-01-08');

  await dialogo.getByLabel('Competência').fill('2027-02');
  await expect(dialogo.getByLabel('Vencimento')).toHaveValue('2027-02-05');
  await salvar(dialogo);

  expect(corpos[0]).not.toHaveProperty('dataVencimento');
  expect(await despesaGravada(page.request, '2027-02', 'Automática')).toEqual({
    vence: '2027-02-05',
    automatico: true,
  });
});

test('edição com data escolhida preserva a data', async ({ page }) => {
  await criar(page, 'Preservada', { dataVencimento: '2027-01-20' });
  await abrirLista(page);
  const dialogo = await abrirEdicao(page, 'Preservada');
  await expect(dialogo.getByLabel('Vencimento')).toHaveValue('2027-01-20');

  await dialogo.getByLabel('Competência').fill('2027-02');
  await expect(dialogo.getByLabel('Vencimento')).toHaveValue('2027-01-20');
  await salvar(dialogo);

  expect(await despesaGravada(page.request, '2027-02', 'Preservada')).toEqual({
    vence: '2027-01-20',
    automatico: false,
  });
});

test('edição: alterar só o vencimento grava a data informada', async ({ page }) => {
  await criar(page, 'Ajustada');
  await abrirLista(page);
  const dialogo = await abrirEdicao(page, 'Ajustada');
  await dialogo.getByLabel('Vencimento').fill('2027-01-25');
  await salvar(dialogo);

  await expect(new LancamentosPage(page).linha('Ajustada')).toContainText('25/01/2027');
  expect(await despesaGravada(page.request, MES, 'Ajustada')).toEqual({
    vence: '2027-01-25',
    automatico: false,
  });
});

test('recorrente: gerada no dia da conta e a edição usa esse dia na nova competência', async ({
  page,
}) => {
  await criarContaRecorrenteViaApi(page.request, {
    descricao: 'Condomínio',
    valorPadrao: 100,
    competenciaInicio: '2027-04',
    diaVencimento: 10,
  });
  await gerarMesViaApi(page.request, '2027-04');
  await abrirLista(page, '2027-04');
  await expect(new LancamentosPage(page).linha('Condomínio')).toContainText('10/04/2027');

  const consultas: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('vencimento-padrao')) consultas.push(r.url());
  });
  const dialogo = await abrirEdicao(page, 'Condomínio');
  await dialogo.getByLabel('Competência').fill('2027-05');
  await expect(dialogo.getByLabel('Vencimento')).toHaveValue('2027-05-10');
  expect(consultas.at(-1)).toContain('contaRecorrenteId=');
  await salvar(dialogo);

  expect((await despesaGravada(page.request, '2027-05', 'Condomínio')).vence).toBe('2027-05-10');
});

test('"Vencida" só na pendente atrasada, e some ao pagar', async ({ page }) => {
  await criar(page, 'Atrasada', { dataVencimento: PASSADA });
  await criar(page, 'De hoje', { dataVencimento: hojeEmSaoPaulo() });
  await criar(page, 'Programada', { dataVencimento: PASSADA, status: 'AGENDADA' });
  await criar(page, 'Quitada', { dataVencimento: PASSADA, status: 'PAGA' });
  await abrirLista(page);
  const lancamentos = new LancamentosPage(page);

  const pendentes = page.getByRole('rowgroup', { name: 'Pendentes' });
  await expect(pendentes.getByRole('row').filter({ hasText: 'Atrasada' })).toContainText('Vencida');
  await expect(lancamentos.linha('De hoje')).not.toContainText('Vencida');
  await expect(lancamentos.linha('Programada')).not.toContainText('Vencida');
  await expect(lancamentos.linha('Quitada')).not.toContainText('Vencida');

  await page.getByRole('combobox', { name: 'Status de Atrasada' }).click();
  await page.getByRole('option', { name: 'Paga' }).click();
  await expect(page.getByRole('rowgroup', { name: 'Pagas' })).toContainText('Atrasada');
  await expect(lancamentos.linha('Atrasada')).not.toContainText('Vencida');
});

// Abaixo de 1600px o botão de ordenar por vencimento fica junto de "Descrição".
for (const largura of [1280, 1920]) {
  test(`ordenação em ${largura}px: vencimento é o padrão; Valor, Descrição e Vencimento reordenam`, async ({
  page,
}) => {
  await page.setViewportSize({ width: largura, height: 900 });
  await criar(page, 'Conta Cê', { dataVencimento: '2027-01-20', valor: 10 });
  await criar(page, 'Conta Bê', { dataVencimento: '2027-01-10', valor: 30 });
  await criar(page, 'Conta Á', { dataVencimento: '2027-01-08', valor: 20 });
  await criar(page, 'Paga depois', { dataVencimento: '2027-01-15', status: 'PAGA', valor: 90 });
  await criar(page, 'Paga antes', { dataVencimento: '2027-01-05', status: 'PAGA', valor: 10 });
  await criar(page, 'Agenda Zê', { dataVencimento: '2027-01-12', status: 'AGENDADA' });
  await criar(page, 'Agenda Eme', { dataVencimento: '2027-01-12', status: 'AGENDADA' });
  await abrirLista(page);

  const linhas = (grupo: string) => page.getByRole('rowgroup', { name: grupo }).getByRole('row');
  const porVencimento = [/Pendentes/, /Conta Á/, /Conta Bê/, /Conta Cê/];
  await expect(linhas('Pendentes')).toHaveText(porVencimento);
  await expect(linhas('Pagas')).toHaveText([/Pagas/, /Paga antes/, /Paga depois/]);
  await expect(linhas('Agendadas')).toHaveText([/Agendadas/, /Agenda Eme/, /Agenda Zê/]);

  const valor = page.getByRole('columnheader', { name: 'Valor' });
  const clicarValor = () => valor.getByText('Valor').click();
  await clicarValor();
  await expect(linhas('Pendentes')).toHaveText([/Pendentes/, /Conta Cê/, /Conta Á/, /Conta Bê/]);
  await expect(linhas('Pagas')).toHaveText([/Pagas/, /Paga antes/, /Paga depois/]);
  await clicarValor();
  await expect(linhas('Pendentes')).toHaveText([/Pendentes/, /Conta Bê/, /Conta Á/, /Conta Cê/]);
  await expect(linhas('Pagas')).toHaveText([/Pagas/, /Paga depois/, /Paga antes/]);
  await clicarValor();
  await expect(linhas('Pendentes')).toHaveText(porVencimento);
  await expect(linhas('Pagas')).toHaveText([/Pagas/, /Paga antes/, /Paga depois/]);

  // O botão fica no cabeçalho "Vencimento" ou, sem a coluna, no de "Descrição".
  const cabecalho = page.getByRole('columnheader', {
    name: largura < 1600 ? /Descrição/ : /^Vencimento/,
  });
  await expect(page.getByRole('columnheader', { name: /^Vencimento/ })).toHaveCount(
    largura < 1600 ? 0 : 1
  );
  const porVencimentoBotao = cabecalho.getByRole('button', { name: 'Vencimento' });
  await porVencimentoBotao.click();
  await expect(linhas('Pendentes')).toHaveText([/Pendentes/, /Conta Cê/, /Conta Bê/, /Conta Á/]);
  await porVencimentoBotao.click();
  await expect(linhas('Pendentes')).toHaveText(porVencimento);

  const porDescricao = page.getByRole('button', { name: 'Descrição' });
  await porDescricao.click();
  await expect(linhas('Pendentes')).toHaveText([/Pendentes/, /Conta Á/, /Conta Bê/, /Conta Cê/]);
  await porDescricao.click();
  await expect(linhas('Pendentes')).toHaveText([/Pendentes/, /Conta Cê/, /Conta Bê/, /Conta Á/]);
  await porDescricao.click();
  await expect(linhas('Pendentes')).toHaveText(porVencimento);
});
}


test('card "A pagar": pendentes por vencimento antes das agendadas, com "Vencida"', async ({
  page,
}) => {
  await criar(page, 'Grande a vencer', { dataVencimento: FUTURA, valor: 900 });
  await criar(page, 'Pequena atrasada', { dataVencimento: PASSADA, valor: 50 });
  await criar(page, 'Agendada antiga', { dataVencimento: '2000-01-02', status: 'AGENDADA' });
  await criar(page, 'Beta a vencer', { dataVencimento: FUTURA, valor: 1 });

  await page.goto(`/inicio?competencia=${MES}`);
  const itens = page.getByRole('region', { name: 'A pagar' }).getByRole('listitem');

  await expect(itens).toHaveText([
    /Pequena atrasada.*Vencida/,
    /Beta a vencer/,
    /Grande a vencer/,
    /Agendada antiga/,
  ]);
  for (const indice of [1, 2, 3]) {
    await expect(itens.nth(indice)).not.toContainText('Vencida');
  }
});

test('lista sem os campos novos não quebra a tela', async ({ page }) => {
  await criar(page, 'Do cache', { dataVencimento: PASSADA });
  const erros: Error[] = [];
  page.on('pageerror', (e) => erros.push(e));
  await listaSemCamposNovos(page);

  await abrirLista(page);
  const linha = new LancamentosPage(page).linha('Do cache');
  await expect(linha).toBeVisible();
  await expect(linha).not.toContainText('Vencida');
  const dialogo = await abrirEdicao(page, 'Do cache');
  await expect(dialogo.getByLabel('Descrição')).toHaveValue('Do cache');
  await page.keyboard.press('Escape');
  await page.goto(`/inicio?competencia=${MES}`);
  await expect(page.getByRole('region', { name: 'A pagar' })).toContainText('Do cache');
  expect(erros).toEqual([]);
});

// Mínimos próximos da largura que a descrição tinha antes do vencimento (216px e 198px).
for (const [largura, larguraMinima] of [
  [1920, 240],
  [1280, 200],
  [800, 190],
]) {
  test(`descrição longa não causa rolagem horizontal na tabela em ${largura}px`, async ({ page }) => {
    const descricao = 'Mensalidade da escola das crianças';
    await criar(page, descricao);
    await page.setViewportSize({ width: largura, height: 800 });
    await abrirLista(page);

    const texto = page.getByRole('row').getByText(descricao, { exact: true });
    await expect(texto).toBeVisible();
    const medidas = await texto.evaluate((el) => ({
      visivel: el.clientWidth,
      total: el.scrollWidth,
    }));
    await test.info().attach(`tabela-${largura}px`, {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    console.log(`descrição em ${largura}px: ${medidas.visivel}px visíveis de ${medidas.total}px`);
    expect(medidas.visivel).toBeGreaterThanOrEqual(larguraMinima);
    await expect(page.getByRole('button', { name: 'Vencimento' })).toBeVisible();
    // A tabela tem rolagem própria, que a medida do `main` não enxerga.
    const semRolagem = await page.evaluate(() =>
      [document.querySelector('main')!, document.querySelector('table')!.parentElement!].every(
        (el) => el.scrollWidth <= el.clientWidth
      )
    );
    expect(semRolagem).toBe(true);
  });
}

for (const largura of [768, 1024, 1279, 1280, 1399, 1400, 1440, 1599, 1600, 1920]) {
  test(`vencimento e "Vencida" legíveis na tabela em ${largura}px`, async ({ page }) => {
    const descricao = 'Mensalidade da escola das crianças';
    await criar(page, descricao, { dataVencimento: PASSADA });
    await page.setViewportSize({ width: largura, height: 800 });
    await abrirLista(page);

    const linha = new LancamentosPage(page).linha(descricao);
    // a fonte da página muda a largura do texto: mede só depois de carregada
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);
    for (const texto of [/10\/01\/2000/, /Vencida/]) {
      const alvo = linha.getByText(texto).last();
      await expect(alvo).toBeVisible();
      const cortado = await alvo.evaluate((el) => {
        const celula = el.closest('td')!.getBoundingClientRect();
        const linha = el.closest('.truncate');
        const caixa = linha?.getBoundingClientRect() ?? celula;
        // numa linha truncada, as reticências ocupam o fim da caixa e cobrem o texto ali
        const reticencias =
          linha && linha.scrollWidth > linha.clientWidth ? parseFloat(getComputedStyle(el).fontSize) : 0;
        const limite = Math.min(caixa.right - reticencias, celula.right);
        return el.getBoundingClientRect().right > limite + 1;
      });
      expect.soft(cortado, `${texto} cortado`).toBe(false);
    }
    const medida = await page.getByRole('row').getByText(descricao, { exact: true })
      .evaluate((el) => ({ visivel: el.clientWidth, total: el.scrollWidth }));
    console.log(`largura ${largura}: descrição ${medida.visivel}px de ${medida.total}px`);
    await page.screenshot({ path: `test-results/telas/despesas-${largura}.png` });
    const semRolagem = await page.evaluate(() =>
      [document.querySelector('main')!, document.querySelector('table')!.parentElement!].every(
        (el) => el.scrollWidth <= el.clientWidth
      )
    );
    expect(semRolagem).toBe(true);
  });
}

// O cabeçalho ordenável é compartilhado com a tabela de receitas.
for (const largura of [800, 1920]) {
  test(`receitas continuam ordenáveis em ${largura}px`, async ({ page }) => {
    for (const [descricao, valor] of [['Receita Bê', 300], ['Receita Á', 200], ['Receita Cê', 100]] as const) {
      await criarReceitaViaApi(page.request, { descricao, valor });
    }
    await page.setViewportSize({ width: largura, height: 800 });
    await page.goto('/lancamentos?tipo=receita');
    const linhas = page.getByRole('row').filter({ hasText: /Receita (Á|Bê|Cê)/ });
    await expect(linhas).toHaveCount(3);

    await page.getByRole('button', { name: 'Valor' }).click();
    await expect(linhas).toHaveText([/Receita Cê/, /Receita Á/, /Receita Bê/]);
    await page.getByRole('button', { name: 'Valor' }).click();
    await expect(linhas).toHaveText([/Receita Bê/, /Receita Á/, /Receita Cê/]);
    await page.getByRole('button', { name: 'Descrição' }).click();
    await expect(linhas).toHaveText([/Receita Á/, /Receita Bê/, /Receita Cê/]);
    await page.screenshot({ path: `test-results/telas/receitas-${largura}.png` });
  });
}
