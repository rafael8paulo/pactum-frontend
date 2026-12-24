import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  competenciaSchema,
  emailSchema,
  senhaNovaSchema,
  textoObrigatorio,
  valorSchema,
} from './validacao.ts';

const aceita = (schema: { safeParse: (v: unknown) => { success: boolean } }, valor: unknown) =>
  schema.safeParse(valor).success;

test('competência exige mês de 01 a 12', () => {
  assert.ok(aceita(competenciaSchema, '2026-12'));
  for (const v of ['2026-13', '2026-00', '26-01']) assert.ok(!aceita(competenciaSchema, v), v);
});

test('senha nova tem de 8 caracteres a 72 bytes', () => {
  assert.ok(aceita(senhaNovaSchema, '12345678'));
  assert.ok(!aceita(senhaNovaSchema, '1234567'));
  assert.ok(!aceita(senhaNovaSchema, 'é'.repeat(37)));
});

test('texto, e-mail e valor respeitam o tamanho do banco', () => {
  assert.ok(!aceita(textoObrigatorio('x'), 'a'.repeat(101)));
  assert.ok(!aceita(emailSchema, `${'a'.repeat(95)}@x.com`));
  assert.ok(aceita(valorSchema, 99999999.99));
  assert.ok(!aceita(valorSchema, 100000000));
});
