import { z } from 'zod';

// Mesmos limites aplicados pela API.
export const TEXTO_MAX = 100;
export const VALOR_MAX = 99999999.99;
export const COMPETENCIA_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export const textoObrigatorio = (mensagem: string) =>
  z.string().min(1, mensagem).max(TEXTO_MAX, `Máximo de ${TEXTO_MAX} caracteres`);

export const valorSchema = z
  .number()
  .positive('Valor deve ser maior que zero')
  .max(VALOR_MAX, 'Valor acima do máximo permitido');

export const competenciaSchema = z.string().regex(COMPETENCIA_REGEX, 'Formato: AAAA-MM');

export const nomeSchema = z
  .string()
  .min(2, 'Nome obrigatório')
  .max(TEXTO_MAX, `Máximo de ${TEXTO_MAX} caracteres`);

export const emailSchema = z
  .string()
  .email('Email inválido')
  .max(TEXTO_MAX, `Máximo de ${TEXTO_MAX} caracteres`);

/** Só para senha nova: contas antigas continuam entrando com a senha que têm. */
export const senhaNovaSchema = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .refine((senha) => new TextEncoder().encode(senha).length <= 72, 'Senha longa demais');
