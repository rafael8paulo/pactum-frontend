import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encerrarSessao, verificarSessao } from './sessao.ts';

const falha = (status?: number) => () =>
  Promise.reject(status ? { response: { status } } : new Error('rede'));

test('sessão expirada (401) apaga o cache', async () => {
  let limpou = 0;
  assert.equal(await verificarSessao(falha(401), () => limpou++), null);
  assert.equal(limpou, 1);
});

test('falha de rede preserva o cache', async () => {
  let limpou = 0;
  assert.equal(await verificarSessao(falha(), () => limpou++), null);
  assert.equal(limpou, 0);
});

test('logout com falha no servidor apaga o cache e avisa', async () => {
  const eventos: string[] = [];
  await encerrarSessao(falha(500), () => eventos.push('limpou'), () => eventos.push('avisou'));
  assert.deepEqual(eventos, ['avisou', 'limpou']);
});
