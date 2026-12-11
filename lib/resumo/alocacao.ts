const centavos = (valor: number) => Math.round(valor * 100) / 100 + 0;

export interface Alocacao {
  despesas: number;
  /** Parte da meta que o saldo do mês de fato cobre. */
  guardado: number;
  /** O que sobra depois das despesas e da meta. */
  livre: number;
  /** Quanto falta para o saldo cobrir a meta. */
  falta: number;
  /** Base das proporções da barra: a receita, ou as despesas quando a superam. */
  base: number;
}

export function calcularAlocacao(receitas: number, despesas: number, meta: number): Alocacao {
  const saldo = centavos(receitas - despesas);
  return {
    despesas,
    guardado: centavos(Math.min(meta, Math.max(0, saldo))),
    livre: centavos(Math.max(0, saldo - meta)),
    falta: meta > 0 ? centavos(Math.max(0, meta - saldo)) : 0,
    base: Math.max(receitas, despesas),
  };
}

export type SituacaoMes =
  | { quando: 'passado' }
  | { quando: 'futuro' }
  | { quando: 'atual'; diasRestantes: number };

/** `diasRestantes` inclui o dia de hoje, como a API de metas. */
export function situacaoDoMes(competencia: string, hoje: Date = new Date()): SituacaoMes {
  const [ano, mes] = competencia.split('-').map(Number);
  const diferenca = (ano - hoje.getFullYear()) * 12 + (mes - 1 - hoje.getMonth());
  if (diferenca < 0) return { quando: 'passado' };
  if (diferenca > 0) return { quando: 'futuro' };
  const ultimoDia = new Date(ano, mes, 0).getDate();
  return { quando: 'atual', diasRestantes: ultimoDia - hoje.getDate() + 1 };
}
