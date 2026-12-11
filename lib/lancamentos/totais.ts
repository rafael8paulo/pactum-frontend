import type { StatusDespesa } from '../../types/despesa';

const centavos = (valor: number) => Math.round(valor * 100) / 100 + 0;

export function somar(itens: { valor: number }[]): number {
  return centavos(itens.reduce((acc, item) => acc + item.valor, 0));
}

export interface TotaisPorStatus {
  PENDENTE: number;
  AGENDADA: number;
  PAGA: number;
  /** Pendentes + agendadas. */
  emAberto: number;
  total: number;
}

export function totaisPorStatus(
  despesas: { valor: number; status: StatusDespesa }[]
): TotaisPorStatus {
  const de = (status: StatusDespesa) => somar(despesas.filter((d) => d.status === status));
  const PENDENTE = de('PENDENTE');
  const AGENDADA = de('AGENDADA');
  return {
    PENDENTE,
    AGENDADA,
    PAGA: de('PAGA'),
    emAberto: centavos(PENDENTE + AGENDADA),
    total: somar(despesas),
  };
}

/** Total por categoria, do maior para o menor. */
export function totaisPorCategoria(
  itens: { valor: number; categoria: string }[]
): { categoria: string; total: number }[] {
  const mapa = new Map<string, number>();
  for (const item of itens) {
    mapa.set(item.categoria, (mapa.get(item.categoria) ?? 0) + item.valor);
  }
  return [...mapa]
    .map(([categoria, total]) => ({ categoria, total: centavos(total) }))
    .sort((a, b) => b.total - a.total);
}
