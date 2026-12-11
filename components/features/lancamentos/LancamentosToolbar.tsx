'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useDespesas } from '@/hooks/useDespesas';
import { useReceitas } from '@/hooks/useReceitas';
import type { TipoLancamento } from '@/lib/lancamentos/constants';
import { somar } from '@/lib/lancamentos/totais';
import { SegmentedTipo } from './SegmentedTipo';

interface LancamentosToolbarProps {
  tipo: TipoLancamento;
  competencia: string;
  busca: string;
  onBuscaChange: (busca: string) => void;
  /** Filtros específicos do tipo. */
  children?: React.ReactNode;
}

/** Barra desktop: tipo com totais à esquerda; busca e filtros à direita. */
export function LancamentosToolbar({
  tipo,
  competencia,
  busca,
  onBuscaChange,
  children,
}: LancamentosToolbarProps) {
  const { data: despesas } = useDespesas(competencia);
  const { data: receitas } = useReceitas(competencia);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <SegmentedTipo
        tipo={tipo}
        totais={{
          despesa: despesas && somar(despesas.despesas),
          receita: receitas && somar(receitas.receitas),
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search
            aria-hidden
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Buscar descrição"
            placeholder="Buscar descrição"
            value={busca}
            onChange={(e) => onBuscaChange(e.target.value)}
            className="h-11 w-56 rounded-xl bg-card pl-9"
          />
        </div>
        {children}
      </div>
    </div>
  );
}
