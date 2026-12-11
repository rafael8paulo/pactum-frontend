import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calcularAlocacao, situacaoDoMes } from './alocacao.ts';

test('divide a receita entre despesas, meta e valor livre', () => {
  assert.deepEqual(calcularAlocacao(8500, 5840.7, 1500), {
    despesas: 5840.7,
    guardado: 1500,
    livre: 1159.3,
    falta: 0,
    base: 8500,
  });
});

test('meta não coberta: nada livre e informa quanto falta', () => {
  const a = calcularAlocacao(600, 0, 1000);
  assert.equal(a.guardado, 600);
  assert.equal(a.livre, 0);
  assert.equal(a.falta, 400);
});

test('despesas acima da receita viram a base da barra', () => {
  const a = calcularAlocacao(100, 250, 0);
  assert.deepEqual([a.base, a.guardado, a.livre, a.falta], [250, 0, 0, 0]);
});

test('conta os dias restantes incluindo hoje', () => {
  const hoje = new Date(2026, 11, 11);
  assert.deepEqual(situacaoDoMes('2026-12', hoje), { quando: 'atual', diasRestantes: 21 });
  assert.deepEqual(situacaoDoMes('2026-11', hoje), { quando: 'passado' });
  assert.deepEqual(situacaoDoMes('2027-01', hoje), { quando: 'futuro' });
});
