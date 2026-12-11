'use client';

import { useMemo } from 'react';
import { LancamentosMobileView } from '@/components/features/lancamentos/LancamentosMobileView';
import { ListagemSkeleton } from '@/components/features/lancamentos/TxListSkeleton';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useReceitas } from '@/hooks/useReceitas';
import { fromReceita } from '@/lib/lancamentos/item';
import { ReceitaDesktopView } from './ReceitaDesktopView';

interface ReceitaTableProps {
  competencia: string;
}

/** Escolhe a apresentação: lista no mobile, tabela com painel no desktop. */
export function ReceitaTable({ competencia }: ReceitaTableProps) {
  const { data, isLoading, isError, refetch, isRefetching, dataUpdatedAt } = useReceitas(competencia);
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const itensMobile = useMemo(() => (data?.receitas ?? []).map(fromReceita), [data]);

  if (isDesktop === undefined) return <ListagemSkeleton />;

  if (isDesktop) return <ReceitaDesktopView competencia={competencia} />;

  return (
    <LancamentosMobileView
      tipo="receita"
      competencia={competencia}
      items={itensMobile}
      isLoading={isLoading}
      isError={isError}
      onRetry={() => refetch()}
      isRetrying={isRefetching}
      dataUpdatedAt={dataUpdatedAt}
    />
  );
}
