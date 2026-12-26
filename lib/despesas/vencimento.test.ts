import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  compararVencimento,
  estaVencida,
  formatarVencimento,
  formatarVencimentoCurto,
  montarDespesaRequest,
  ordenarAPagar,
  usaPadrao,
  vencimentoExibido,
} from './vencimento.ts';

const automatica = {
  competencia: '2027-01',
  dataVencimento: '2027-01-08',
  vencimentoAutomatico: true,
};
const escolhida = { ...automatica, dataVencimento: '2027-01-20', vencimentoAutomatico: false };

test('criação com data intocada mostra o padrão e não a envia', () => {
  const estado = { valorCampo: null, competencia: '2027-01' };
  assert.equal(usaPadrao(estado), true);
  assert.equal(vencimentoExibido({ ...estado, padrao: '2027-01-08' }), '2027-01-08');
  assert.deepEqual(montarDespesaRequest({ competencia: '2027-01', dataVencimento: null }), {
    competencia: '2027-01',
  });
});

test('data alterada é mantida na troca de competência e enviada', () => {
  const estado = { valorCampo: '2027-01-20', competencia: '2027-02' };
  assert.equal(usaPadrao(estado), false);
  assert.equal(vencimentoExibido({ ...estado, padrao: '2027-02-05' }), '2027-01-20');
  assert.deepEqual(montarDespesaRequest({ dataVencimento: '2027-01-20' }), {
    dataVencimento: '2027-01-20',
  });
});

test('campo deixado em branco fica em branco e não envia ""', () => {
  assert.equal(
    vencimentoExibido({ valorCampo: '', competencia: '2027-01', padrao: '2027-01-08' }),
    ''
  );
  assert.equal('dataVencimento' in montarDespesaRequest({ dataVencimento: '' }), false);
});

test('edição automática mostra a data atual e o padrão novo só ao trocar a competência', () => {
  const mesma = { valorCampo: null, competencia: '2027-01', atual: automatica };
  assert.equal(usaPadrao(mesma), false);
  assert.equal(vencimentoExibido(mesma), '2027-01-08');

  const outra = { ...mesma, competencia: '2027-02' };
  assert.equal(usaPadrao(outra), true);
  assert.equal(vencimentoExibido({ ...outra, padrao: '2027-02-05' }), '2027-02-05');
});

test('edição com data escolhida preserva a data na troca de competência', () => {
  const estado = { valorCampo: null, competencia: '2027-02', atual: escolhida };
  assert.equal(usaPadrao(estado), false);
  assert.equal(vencimentoExibido(estado), '2027-01-20');
});

test('padrão indisponível deixa o campo vazio', () => {
  assert.equal(vencimentoExibido({ valorCampo: null, competencia: '2027-01' }), '');
  assert.equal(
    vencimentoExibido({ valorCampo: null, competencia: '2027-02', atual: automatica }),
    ''
  );
});

test('cache sem os campos não consulta o padrão nem quebra', () => {
  const estado = { valorCampo: null, competencia: '2027-02', atual: { competencia: '2027-01' } };
  assert.equal(usaPadrao(estado), false);
  assert.equal(vencimentoExibido(estado), '');
  assert.equal(estaVencida({ status: 'PENDENTE' }), false);
});

test('"Vencida" só vale para pendente marcada pela API', () => {
  assert.equal(estaVencida({ status: 'PENDENTE', vencida: true }), true);
  assert.equal(estaVencida({ status: 'PENDENTE', vencida: false }), false);
  assert.equal(estaVencida({ status: 'PAGA', vencida: true }), false);
  assert.equal(estaVencida({ status: 'AGENDADA', vencida: true }), false);
});

test('ordena por vencimento e desempata pela descrição; sem data vai ao fim', () => {
  const lista = [
    { descricao: 'sem data' },
    { descricao: 'b', dataVencimento: '2027-01-20' },
    { descricao: 'Luz', dataVencimento: '2027-01-08' },
    { descricao: 'Água', dataVencimento: '2027-01-08' },
  ];
  assert.deepEqual(
    [...lista].sort(compararVencimento).map((d) => d.descricao),
    ['Água', 'Luz', 'b', 'sem data']
  );
});

test('"A pagar": pendentes antes das agendadas, cada parte por vencimento, sem pagas', () => {
  const lista = [
    { descricao: 'ag', status: 'AGENDADA', dataVencimento: '2027-01-01' },
    { descricao: 'a vencer', status: 'PENDENTE', dataVencimento: '2027-01-20' },
    { descricao: 'paga', status: 'PAGA', dataVencimento: '2027-01-01' },
    { descricao: 'vencida', status: 'PENDENTE', dataVencimento: '2027-01-08' },
  ] as const;
  assert.deepEqual(
    ordenarAPagar([...lista]).map((d) => d.descricao),
    ['vencida', 'a vencer', 'ag']
  );
});

test('formata a data sem depender do fuso', () => {
  assert.equal(formatarVencimento('2027-01-08'), '08/01/2027');
  assert.equal(formatarVencimentoCurto('2027-01-08'), '08/01');
});
