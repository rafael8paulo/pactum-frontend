import assert from 'node:assert/strict';
import { test } from 'node:test';
import { totaisPorCategoria, totaisPorStatus } from './totais.ts';

test('soma por status sem ruído de ponto flutuante', () => {
  const totais = totaisPorStatus([
    { valor: 0.1, status: 'PENDENTE' },
    { valor: 0.2, status: 'AGENDADA' },
    { valor: 10, status: 'PAGA' },
  ]);
  assert.equal(totais.emAberto, 0.3);
  assert.equal(totais.PAGA, 10);
  assert.equal(totais.total, 10.3);
});

test('agrupa por categoria do maior para o menor', () => {
  assert.deepEqual(
    totaisPorCategoria([
      { categoria: 'LAZER', valor: 5 },
      { categoria: 'SERVICOS', valor: 20 },
      { categoria: 'LAZER', valor: 30 },
    ]),
    [
      { categoria: 'LAZER', total: 35 },
      { categoria: 'SERVICOS', total: 20 },
    ]
  );
});
