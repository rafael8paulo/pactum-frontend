const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Busca por descrição ignorando caixa e acentos. Termo vazio casa com tudo. */
export function correspondeBusca(descricao: string, termo: string): boolean {
  return normalizar(descricao).includes(normalizar(termo.trim()));
}
