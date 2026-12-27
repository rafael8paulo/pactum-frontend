import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  PRAZOS,
  PRAZO_PADRAO,
  ehHoje,
  estadoDoQuadro,
  formatarDataCobranca,
  mensagemSemCobrancas,
  textoQuantidade,
  type ConsultaDoPrazo,
} from './proximas-cobrancas.ts';

const consulta = (parcial: Partial<ConsultaDoPrazo>): ConsultaDoPrazo => ({
  quantidade: undefined,
  isError: false,
  errorUpdateCount: 0,
  fetchStatus: 'fetching',
  ...parcial,
});

test('oferece 7, 15 e 30 dias, com 7 ao abrir', () => {
  assert.deepEqual([...PRAZOS], [7, 15, 30]);
  assert.equal(PRAZO_PADRAO, 7);
});

test('sem dados do prazo e sem falha: carregando', () => {
  assert.equal(estadoDoQuadro(consulta({})), 'carregando');
  assert.equal(estadoDoQuadro(consulta({ fetchStatus: 'idle' })), 'carregando');
});

test('falha sem dados: erro, nunca lista vazia', () => {
  const estado = estadoDoQuadro(
    consulta({ isError: true, errorUpdateCount: 1, fetchStatus: 'idle' })
  );
  assert.equal(estado, 'erro');
});

test('nova tentativa após erro mantém o erro visível', () => {
  assert.equal(estadoDoQuadro(consulta({ errorUpdateCount: 1 })), 'erro');
});

test('sem conexão e sem dados: erro', () => {
  assert.equal(estadoDoQuadro(consulta({ fetchStatus: 'paused' })), 'erro');
});

test('com dados do prazo, a quantidade da API decide entre lista e vazio', () => {
  assert.equal(estadoDoQuadro(consulta({ quantidade: 0, fetchStatus: 'idle' })), 'vazio');
  assert.equal(estadoDoQuadro(consulta({ quantidade: 4, fetchStatus: 'idle' })), 'lista');
});

test('dados salvos prevalecem sobre falha e falta de conexão', () => {
  const falha = { isError: true, errorUpdateCount: 2 };
  assert.equal(estadoDoQuadro(consulta({ quantidade: 1, ...falha })), 'lista');
  assert.equal(estadoDoQuadro(consulta({ quantidade: 0, ...falha })), 'vazio');
  assert.equal(estadoDoQuadro(consulta({ quantidade: 1, fetchStatus: 'paused' })), 'lista');
});

test('singular só em 1 cobrança', () => {
  assert.equal(textoQuantidade(0), '0 cobranças');
  assert.equal(textoQuantidade(1), '1 cobrança');
  assert.equal(textoQuantidade(5), '5 cobranças');
});

test('a mensagem de vazio acompanha o prazo', () => {
  assert.equal(mensagemSemCobrancas(15), 'Nenhuma cobrança prevista nos próximos 15 dias.');
});

test('formata a data e reconhece o dia de hoje no fuso local', () => {
  const hoje = new Date(2026, 3, 10, 23, 30);
  assert.equal(formatarDataCobranca('2026-04-10'), '10/04/2026');
  assert.equal(ehHoje('2026-04-10', hoje), true);
  assert.equal(ehHoje('2026-04-11', hoje), false);
  assert.equal(ehHoje('2027-04-10', hoje), false);
});
