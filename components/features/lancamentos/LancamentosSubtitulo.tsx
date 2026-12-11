'use client';

import { useDespesas } from '@/hooks/useDespesas';
import { useReceitas } from '@/hooks/useReceitas';

interface LancamentosSubtituloProps {
  competencia: string;
}

const contar = (n: number, singular: string) => `${n} ${n === 1 ? singular : `${singular}s`}`;

export function LancamentosSubtitulo({ competencia }: LancamentosSubtituloProps) {
  const { data: despesas } = useDespesas(competencia);
  const { data: receitas } = useReceitas(competencia);

  if (!despesas || !receitas) return null;

  return (
    <p>
      {contar(despesas.despesas.length, 'despesa')} e {contar(receitas.receitas.length, 'receita')}{' '}
      neste mês
    </p>
  );
}
