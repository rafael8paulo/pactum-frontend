'use client';

import { useMemo } from 'react';
import { LancamentosMobileView } from '@/components/features/lancamentos/LancamentosMobileView';
import { ListagemSkeleton } from '@/components/features/lancamentos/TxListSkeleton';
import { useAtualizarStatusDespesa, useDespesas } from '@/hooks/useDespesas';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { fromDespesa } from '@/lib/lancamentos/item';
import type { DespesaFilters } from '@/types/despesa';
import { DespesaDesktopView } from './DespesaDesktopView';

interface DespesaTableProps {
  competencia: string;
  filters?: DespesaFilters;
}

/** Escolhe a apresentação: lista no mobile, tabela agrupada com painel no desktop. */
export function DespesaTable({ competencia, filters }: DespesaTableProps) {
  // O status é filtrado no cliente: a mesma lista (sem status) alimenta os contadores dos chips.
  const { status: statusFiltro, ...filtrosServidor } = filters ?? {};
  const { data, isLoading, isError, refetch, isRefetching, dataUpdatedAt } = useDespesas(
    competencia,
    Object.keys(filtrosServidor).length > 0 ? filtrosServidor : undefined
  );
  const atualizarStatus = useAtualizarStatusDespesa();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const itensMobile = useMemo(() => (data?.despesas ?? []).map(fromDespesa), [data]);

  if (isDesktop === undefined) return <ListagemSkeleton />;

  if (isDesktop) {
    return <DespesaDesktopView competencia={competencia} filters={filters} />;
  }

  return (
    <LancamentosMobileView
      tipo="despesa"
      competencia={competencia}
      items={itensMobile}
      statusAtivo={statusFiltro}
      isLoading={isLoading}
      isError={isError}
      onRetry={() => refetch()}
      isRetrying={isRefetching}
      dataUpdatedAt={dataUpdatedAt}
      onMarcarPaga={(item) => atualizarStatus.mutate({ id: item.id, status: 'PAGA' })}
    />
  );
}
