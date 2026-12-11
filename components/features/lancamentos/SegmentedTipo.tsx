'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { SegmentedControl } from '@/components/ui/segmented-control';
import type { TipoLancamento } from '@/lib/lancamentos/constants';
import { formatCurrency } from '@/lib/utils';

interface SegmentedTipoProps {
  tipo: TipoLancamento;
  /** Desktop: total do mês ao lado de cada rótulo. */
  totais?: Partial<Record<TipoLancamento, number>>;
}

export function SegmentedTipo({ tipo, totais }: SegmentedTipoProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleChange(next: TipoLancamento) {
    if (next === tipo) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('tipo', next);
    // receitas não têm status: o filtro não pode sobreviver à troca
    if (next === 'receita') params.delete('status');
    router.replace(`${pathname}?${params.toString()}`);
  }

  const rotulo = (texto: string, valor: number | undefined) =>
    valor === undefined ? texto : `${texto} · ${formatCurrency(valor)}`;

  return (
    <SegmentedControl<TipoLancamento>
      aria-label="Tipo de lançamento"
      className="[&>button]:whitespace-nowrap"
      value={tipo}
      onValueChange={handleChange}
      options={[
        { value: 'despesa', label: rotulo('Despesas', totais?.despesa) },
        { value: 'receita', label: rotulo('Receitas', totais?.receita) },
      ]}
    />
  );
}
