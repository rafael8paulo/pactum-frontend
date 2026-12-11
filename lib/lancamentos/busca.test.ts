import assert from 'node:assert/strict';
import { test } from 'node:test';
import { correspondeBusca } from './busca.ts';

test('ignora caixa, acentos e espaços nas pontas', () => {
  assert.equal(correspondeBusca('Conta de Água', ' agua '), true);
  assert.equal(correspondeBusca('Internet', 'agua'), false);
  assert.equal(correspondeBusca('Internet', ''), true);
});
