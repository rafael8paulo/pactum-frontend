'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { MetaEconomiaCard } from './MetaEconomiaCard';
import { MetaResumoCard } from './MetaResumoCard';

interface MetaInicioProps {
  competencia: string;
}

/** Monta só uma das apresentações, para o marco não ser celebrado duas vezes. */
export function MetaInicio({ competencia }: MetaInicioProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');

  if (isDesktop === undefined) return <Skeleton className="h-[220px] w-full rounded-2xl" />;

  return isDesktop ? (
    <MetaResumoCard competencia={competencia} />
  ) : (
    <MetaEconomiaCard competencia={competencia} />
  );
}
