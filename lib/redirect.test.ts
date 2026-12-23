import assert from 'node:assert/strict';
import { test } from 'node:test';
import { safeInternalPath } from './redirect.ts';

test('mantém caminho interno com consulta e âncora', () => {
  assert.equal(safeInternalPath('/lancamentos?mes=2026-12#topo'), '/lancamentos?mes=2026-12#topo');
});

test('recusa variações que apontam para outro domínio', () => {
  for (const malicioso of [
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/.//evil.example',
    '/..//evil.example',
    'https://evil.example',
    '//[',
  ]) {
    assert.equal(safeInternalPath(malicioso), null, JSON.stringify(malicioso));
  }
});

test('recusa ausência de destino e retorno ao login', () => {
  for (const destino of [null, undefined, '', '/login', '/login?redirect=/inicio']) {
    assert.equal(safeInternalPath(destino), null, String(destino));
  }
});
