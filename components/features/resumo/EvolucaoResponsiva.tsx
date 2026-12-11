'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { EvolucaoCompacta } from './EvolucaoCompacta';
import { EvolucaoDesktop } from './EvolucaoDesktop';

interface EvolucaoResponsivaProps {
  competencia: string;
}

export function EvolucaoResponsiva({ competencia }: EvolucaoResponsivaProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const ano = Number(competencia.split('-')[0]);

  return (
    <div
      id="evolucao"
      className="scroll-mt-4 md:flex md:h-full md:flex-col md:rounded-2xl md:border md:bg-card md:p-5"
    >
      <div className="mb-3 hidden items-center justify-between gap-2 md:flex">
        <h2 className="text-[15px] font-semibold">Evolução em {ano}</h2>
        <ul className="flex gap-4 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-pos" />
            Receitas
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-neg" />
            Despesas
          </li>
        </ul>
      </div>
      {isDesktop === undefined ? (
        <Skeleton className="h-[180px] w-full rounded-2xl" />
      ) : isDesktop ? (
        <div className="relative min-h-[300px] flex-1">
          <div className="absolute inset-0">
            <EvolucaoDesktop competencia={competencia} />
          </div>
        </div>
      ) : (
        <EvolucaoCompacta competencia={competencia} />
      )}
    </div>
  );
}
