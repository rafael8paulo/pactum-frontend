import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getLoginPath, safeInternalPath } from './redirect.ts';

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

test('login guarda a página atual e não se repete quando já está nele', () => {
  const escopo = globalThis as { window?: unknown };
  const em = (pathname: string, search = '') => {
    escopo.window = { location: { pathname, search } };
    return getLoginPath();
  };
  try {
    assert.equal(
      em('/lancamentos', '?tipo=receita'),
      '/login?redirect=%2Flancamentos%3Ftipo%3Dreceita'
    );
    assert.equal(em('/login', '?redirect=%2Flancamentos'), null);
  } finally {
    delete escopo.window;
  }
});
