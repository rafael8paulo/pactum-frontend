import assert from 'node:assert/strict';
import { test } from 'node:test';
import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { instalarCsrf } from './csrf.ts';

type Resposta = { status: number; data?: unknown };

function montar(responder: (config: InternalAxiosRequestConfig) => Resposta) {
  const chamadas: { url?: string; token?: unknown }[] = [];
  const adapter: AxiosAdapter = async (config) => {
    chamadas.push({ url: config.url, token: config.headers.get('X-CSRF-TOKEN') ?? undefined });
    const { status, data } = responder(config);
    const response = { status, data, statusText: '', headers: {}, config };
    if (status >= 400) throw new AxiosError('erro', undefined, config, null, response);
    return response;
  };
  const api = axios.create({ adapter });
  return { api, descartar: instalarCsrf(api), chamadas };
}

const token = (valor: string) => ({ status: 200, data: { headerName: 'X-CSRF-TOKEN', token: valor } });

test('busca o token uma vez e o envia só em requisições que alteram dados', async () => {
  const { api, chamadas } = montar((c) => (c.url === '/api/v1/auth/csrf' ? token('t1') : { status: 200 }));
  await api.get('/lista');
  await api.post('/a');
  await api.delete('/b');
  assert.deepEqual(chamadas, [
    { url: '/lista', token: undefined },
    { url: '/api/v1/auth/csrf', token: undefined },
    { url: '/a', token: 't1' },
    { url: '/b', token: 't1' },
  ]);
});

test('renova o token depois de descartado (login e logout)', async () => {
  let n = 0;
  const { api, descartar, chamadas } = montar((c) =>
    c.url === '/api/v1/auth/csrf' ? token(`t${++n}`) : { status: 200 }
  );
  await api.post('/a');
  descartar();
  await api.post('/b');
  assert.equal(chamadas.at(-1)?.token, 't2');
});

test('em 403 busca um token novo e repete uma única vez', async () => {
  let n = 0;
  const { api, chamadas } = montar((c) =>
    c.url === '/api/v1/auth/csrf' ? token(`t${++n}`) : { status: 403 }
  );
  await assert.rejects(api.post('/a'));
  assert.deepEqual(
    chamadas.filter((c) => c.url === '/a').map((c) => c.token),
    ['t1', 't2']
  );
});

test('sem o endpoint do token a requisição segue sem cabeçalho', async () => {
  const { api, chamadas } = montar((c) => (c.url === '/api/v1/auth/csrf' ? { status: 404 } : { status: 201 }));
  const resposta = await api.post('/a');
  assert.equal(resposta.status, 201);
  assert.equal(chamadas.at(-1)?.token, undefined);
});
