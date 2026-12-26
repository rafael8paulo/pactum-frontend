import { test, expect, type Page } from '@playwright/test';
import { criarContaRecorrenteViaApi, criarDespesaViaApi } from './support/api';
import {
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

test.use({ storageState: { cookies: [], origins: [] } });

const MES = '2027-01';

async function abrirLista(page: Page, competencia = MES) {
  await page.goto(`/lancamentos?tipo=despesa&competencia=${competencia}`);
}

async function abrirRapido(page: Page, descricao: string) {
  await page.getByRole('button', { name: 'Novo lançamento' }).click();
  const gaveta = page.getByRole('dialog', { name: 'Novo lançamento' });
  await preencher(gaveta, descricao);
  return gaveta;
}

async function preencher(gaveta: ReturnType<Page['getByRole']>, descricao: string) {
  await gaveta.getByLabel('Valor (R$)').fill('100,00');
  await gaveta.getByLabel('Descrição').fill(descricao);
}

async function salvar(gaveta: ReturnType<Page['getByRole']>) {
  await gaveta.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(gaveta).toBeHidden();
}

/** O seletor de mês abre no ano da competência atual do lançamento. */
async function mudarCompetencia(page: Page, mes: 'Jan' | 'Fev') {
  await page.getByRole('button', { name: /^Competência/ }).click();
  await page.getByRole('button', { name: new RegExp(`^${mes} de 2027`) }).click();
}

const linha = (page: Page, descricao: string) =>
  page.getByRole('button', { name: new RegExp(descricao) });

async function abrirDetalhe(page: Page, descricao: string) {
  await linha(page, descricao).click();
  return page.getByRole('dialog', { name: descricao });
}

function criar(
  page: Page,
  descricao: string,
  dados: { dataVencimento?: string; status?: 'PENDENTE' | 'AGENDADA' | 'PAGA' } = {}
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

test('lançamento rápido vem com o padrão, acompanha a competência e não envia a data', async ({
  page,
}) => {
  const corpos = corposEnviados(page);
  await abrirLista(page);
  const gaveta = await abrirRapido(page, 'Intocada');
  const vencimento = gaveta.getByLabel('Vencimento');
  await expect(vencimento).toHaveValue('2027-01-08');

  await mudarCompetencia(page, 'Fev');
  await expect(vencimento).toHaveValue('2027-02-05');
  await mudarCompetencia(page, 'Jan');
  await expect(vencimento).toHaveValue('2027-01-08');
  await salvar(gaveta);

  expect(corpos[0]).not.toHaveProperty('dataVencimento');
  await expect(linha(page, 'Intocada')).toContainText('Venc. 08/01');
  expect(await despesaGravada(page.request, MES, 'Intocada')).toEqual({
    vence: '2027-01-08',
    automatico: true,
  });
});

test('data alterada é mantida na troca de competência e gravada', async ({ page }) => {
  await abrirLista(page);
  const gaveta = await abrirRapido(page, 'Escolhida');
  const vencimento = gaveta.getByLabel('Vencimento');
  await expect(vencimento).toHaveValue('2027-01-08');
  await vencimento.fill('2027-01-20');
  await mudarCompetencia(page, 'Fev');
  await expect(vencimento).toHaveValue('2027-01-20');
  await salvar(gaveta);

  expect(await despesaGravada(page.request, '2027-02', 'Escolhida')).toEqual({
    vence: '2027-01-20',
    automatico: false,
  });
});

test('"Salvar e adicionar outro" volta o vencimento ao padrão', async ({ page }) => {
  const corpos = corposEnviados(page);
  await abrirLista(page);
  const gaveta = await abrirRapido(page, 'Primeira');
  const vencimento = gaveta.getByLabel('Vencimento');
  await expect(vencimento).toHaveValue('2027-01-08');
  await vencimento.fill('2027-01-20');
  await gaveta.getByRole('button', { name: 'Salvar e adicionar outro' }).click();

  await expect(gaveta.getByLabel('Descrição')).toHaveValue('');
  await expect(vencimento).toHaveValue('2027-01-08');
  await preencher(gaveta, 'Segunda');
  await salvar(gaveta);

  expect(corpos[1]).not.toHaveProperty('dataVencimento');
  expect((await despesaGravada(page.request, MES, 'Primeira')).vence).toBe('2027-01-20');
  expect(await despesaGravada(page.request, MES, 'Segunda')).toEqual({
    vence: '2027-01-08',
    automatico: true,
  });
});

test('salvar antes de o novo padrão chegar grava o padrão da nova competência', async ({ page }) => {
  const corpos = corposEnviados(page);
  await abrirLista(page);
  const gaveta = await abrirRapido(page, 'Apressada');
  await expect(gaveta.getByLabel('Vencimento')).toHaveValue('2027-01-08');
  const liberar = await segurarPadrao(page);

  await mudarCompetencia(page, 'Fev');
  await salvar(gaveta);
  liberar();

  expect(corpos[0]).not.toHaveProperty('dataVencimento');
  expect((await despesaGravada(page.request, '2027-02', 'Apressada')).vence).toBe('2027-02-05');
});

test('com o padrão indisponível o lançamento é salvo e a API define a data', async ({ page }) => {
  const corpos = corposEnviados(page);
  await page.route(PADRAO_PATTERN, (route) => route.abort());
  await abrirLista(page);
  const gaveta = await abrirRapido(page, 'Sem padrão');
  await expect(gaveta.getByLabel('Vencimento')).toHaveValue('');
  await salvar(gaveta);

  expect(corpos[0]).not.toHaveProperty('dataVencimento');
  expect((await despesaGravada(page.request, MES, 'Sem padrão')).vence).toBe('2027-01-08');
});

test('data fora do intervalo mostra a mensagem da API', async ({ page }) => {
  await abrirLista(page);
  const gaveta = await abrirRapido(page, 'Distante');
  const vencimento = gaveta.getByLabel('Vencimento');
  await expect(vencimento).toHaveValue('2027-01-08');
  await vencimento.fill('2101-01-01');
  await gaveta.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(
    page.getByText('O vencimento deve estar entre 01/01/2000 e 31/12/2100').first()
  ).toBeVisible();
  await expect(gaveta).toBeVisible();
});

test('detalhe mostra o vencimento e a edição grava a data alterada', async ({ page }) => {
  await criar(page, 'Editável', { dataVencimento: '2027-01-20' });
  await abrirLista(page);
  const detalhe = await abrirDetalhe(page, 'Editável');
  await expect(detalhe).toContainText('20/01/2027');

  await detalhe.getByRole('button', { name: 'Editar' }).click();
  const edicao = page.getByRole('dialog', { name: 'Editar lançamento' });
  await expect(edicao.getByLabel('Vencimento')).toHaveValue('2027-01-20');
  await edicao.getByLabel('Vencimento').fill('2027-01-25');
  await edicao.getByRole('button', { name: 'Salvar' }).click();
  await expect(edicao).toBeHidden();

  await expect(linha(page, 'Editável')).toContainText('Venc. 25/01');
  expect(await despesaGravada(page.request, MES, 'Editável')).toEqual({
    vence: '2027-01-25',
    automatico: false,
  });
});

test('editar sem tocar no vencimento mantém a data automática', async ({ page }) => {
  await criar(page, 'Automática');
  const corpos = corposEnviados(page);
  await abrirLista(page);
  const detalhe = await abrirDetalhe(page, 'Automática');
  await detalhe.getByRole('button', { name: 'Editar' }).click();
  const edicao = page.getByRole('dialog', { name: 'Editar lançamento' });
  await expect(edicao.getByLabel('Vencimento')).toHaveValue('2027-01-08');
  await edicao.getByRole('button', { name: 'Salvar' }).click();
  await expect(edicao).toBeHidden();

  expect(corpos[0]).not.toHaveProperty('dataVencimento');
  expect(await despesaGravada(page.request, MES, 'Automática')).toEqual({
    vence: '2027-01-08',
    automatico: true,
  });
});

test('despesa recorrente aparece com o dia da conta', async ({ page }) => {
  await criarContaRecorrenteViaApi(page.request, {
    descricao: 'Condomínio',
    valorPadrao: 100,
    competenciaInicio: '2027-04',
    diaVencimento: 10,
  });
  await gerarMesViaApi(page.request, '2027-04');
  await abrirLista(page, '2027-04');

  await expect(linha(page, 'Condomínio')).toContainText('Venc. 10/04');
  const detalhe = await abrirDetalhe(page, 'Condomínio');
  await expect(detalhe).toContainText('10/04/2027');
  await detalhe.getByRole('button', { name: 'Editar' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Editar lançamento' }).getByLabel('Vencimento')
  ).toHaveValue('2027-04-10');
});

test('"Vencida" só na pendente atrasada, e some ao pagar', async ({ page }) => {
  await criar(page, 'Atrasada', { dataVencimento: PASSADA });
  await criar(page, 'De hoje', { dataVencimento: hojeEmSaoPaulo() });
  await criar(page, 'Programada', { dataVencimento: PASSADA, status: 'AGENDADA' });
  await criar(page, 'Quitada', { dataVencimento: PASSADA, status: 'PAGA' });
  await abrirLista(page);

  const pendentes = page.getByRole('region', { name: 'Pendentes' });
  await expect(pendentes.getByRole('button', { name: /Atrasada/ })).toContainText('Vencida');
  for (const descricao of ['De hoje', 'Programada', 'Quitada']) {
    await expect(linha(page, descricao)).not.toContainText('Vencida');
  }

  const detalhe = await abrirDetalhe(page, 'Atrasada');
  await expect(detalhe).toContainText('10/01/2000');
  await expect(detalhe).toContainText('Vencida');
  await detalhe.getByRole('tab', { name: 'Paga' }).click();
  await expect(detalhe).not.toContainText('Vencida');
  await detalhe.getByRole('button', { name: 'Fechar' }).click();

  await expect(page.getByRole('region', { name: 'Pagas' })).toContainText('Atrasada');
  await expect(linha(page, 'Atrasada')).not.toContainText('Vencida');
});

test('cada grupo vem do vencimento mais antigo ao mais novo', async ({ page }) => {
  await criar(page, 'Conta Cê', { dataVencimento: '2027-01-20' });
  await criar(page, 'Conta Bê', { dataVencimento: '2027-01-10' });
  await criar(page, 'Conta Á', { dataVencimento: '2027-01-08' });
  await criar(page, 'Paga depois', { dataVencimento: '2027-01-15', status: 'PAGA' });
  await criar(page, 'Paga antes', { dataVencimento: '2027-01-05', status: 'PAGA' });
  await criar(page, 'Agenda Zê', { dataVencimento: '2027-01-12', status: 'AGENDADA' });
  await criar(page, 'Agenda Eme', { dataVencimento: '2027-01-12', status: 'AGENDADA' });
  await abrirLista(page);

  const itens = (grupo: string) => page.getByRole('region', { name: grupo }).getByRole('button');
  await expect(itens('Pendentes')).toHaveText([/Conta Á/, /Conta Bê/, /Conta Cê/]);
  await expect(itens('Pagas')).toHaveText([/Paga antes/, /Paga depois/]);
  await expect(itens('Agendadas')).toHaveText([/Agenda Eme/, /Agenda Zê/]);
});

test('lista sem os campos novos não quebra a tela', async ({ page }) => {
  await criar(page, 'Do cache', { dataVencimento: PASSADA });
  const erros: Error[] = [];
  page.on('pageerror', (e) => erros.push(e));
  await listaSemCamposNovos(page);
  await abrirLista(page);

  await expect(linha(page, 'Do cache')).not.toContainText('Vencida');
  const detalhe = await abrirDetalhe(page, 'Do cache');
  await detalhe.getByRole('button', { name: 'Editar' }).click();
  await expect(page.getByRole('dialog', { name: 'Editar lançamento' })).toBeVisible();
  expect(erros).toEqual([]);
});
