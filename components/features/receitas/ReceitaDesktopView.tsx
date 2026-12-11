'use client';

import { useMemo, useState } from 'react';
import { DadosSalvosLabel } from '@/components/features/layout/DadosSalvosLabel';
import { EmptyState } from '@/components/features/layout/EmptyState';
import { ErrorState } from '@/components/features/layout/ErrorState';
import { TableSkeleton } from '@/components/features/layout/TableSkeleton';
import { AdicionarLancamentoAction } from '@/components/features/lancamentos/AdicionarLancamentoAction';
import { LancamentosToolbar } from '@/components/features/lancamentos/LancamentosToolbar';
import { PainelCategorias } from '@/components/features/lancamentos/PainelCategorias';
import { RemoverLancamentoButton } from '@/components/features/shared/RemoverLancamentoButton';
import { SortableTableHead } from '@/components/features/shared/SortableTableHead';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useReceitas, useRemoverReceita } from '@/hooks/useReceitas';
import { useSortableData } from '@/hooks/useSortableData';
import { correspondeBusca } from '@/lib/lancamentos/busca';
import { getCategoriaMeta } from '@/lib/lancamentos/constants';
import { somar } from '@/lib/lancamentos/totais';
import { formatCompetencia, formatCurrency } from '@/lib/utils';
import type { Receita } from '@/types/receita';
import { EditarReceitaDialog } from './EditarReceitaDialog';

interface ReceitaDesktopViewProps {
  competencia: string;
}

export function ReceitaDesktopView({ competencia }: ReceitaDesktopViewProps) {
  const { data, isLoading, isError, refetch, isRefetching, dataUpdatedAt } = useReceitas(competencia);
  const remover = useRemoverReceita();
  const [busca, setBusca] = useState('');
  const [removendoId, setRemovendoId] = useState<string | null>(null);

  const todas = data?.receitas ?? [];
  const visiveis = useMemo(
    () => (data?.receitas ?? []).filter((r) => correspondeBusca(r.descricao, busca)),
    [data, busca]
  );
  const { sortedData, sortConfig, requestSort } = useSortableData<Receita>(visiveis);

  async function handleRemover(id: string) {
    setRemovendoId(id);
    try {
      await remover.mutateAsync(id);
    } finally {
      setRemovendoId(null);
    }
  }

  function conteudo() {
    if (isLoading) return <TableSkeleton />;

    if (isError && !data) {
      return <ErrorState onRetry={() => void refetch()} isRetrying={isRefetching} />;
    }

    if (!todas.length) {
      return (
        <EmptyState
          title={`Nenhuma receita em ${formatCompetencia(competencia)}`}
          message="Registre a primeira receita deste mês."
        >
          <AdicionarLancamentoAction tipo="receita" competencia={competencia} />
        </EmptyState>
      );
    }

    if (!visiveis.length) {
      return (
        <EmptyState
          title={`Nenhuma receita em ${formatCompetencia(competencia)}`}
          message="Nenhuma receita corresponde à busca."
        />
      );
    }

    return (
      <>
        <Table>
          <TableHeader>
            <TableRow>
              <SortableTableHead<Receita>
                label="Descrição"
                sortKey="descricao"
                sortConfig={sortConfig}
                onSort={requestSort}
              />
              <SortableTableHead<Receita>
                label="Categoria"
                sortKey="categoria"
                sortConfig={sortConfig}
                onSort={requestSort}
              />
              <SortableTableHead<Receita>
                label="Valor"
                sortKey="valor"
                sortConfig={sortConfig}
                onSort={requestSort}
                className="text-right"
              />
              <TableHead>
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedData.map((receita) => {
              const categoria = getCategoriaMeta('receita', receita.categoria);
              const Icon = categoria.icon;
              return (
                <TableRow key={receita.id}>
                  <TableCell className="max-w-0 py-2.5">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pos-tint text-pos"
                      >
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span className="truncate text-sm font-semibold">{receita.descricao}</span>
                    </div>
                  </TableCell>
                  <TableCell className="w-40 py-2.5 text-muted-foreground">
                    {categoria.label}
                  </TableCell>
                  <TableCell className="w-36 whitespace-nowrap py-2.5 text-right font-numeric font-bold tabular-nums text-pos">
                    {formatCurrency(receita.valor)}
                  </TableCell>
                  <TableCell className="w-24 py-2.5">
                    <div className="flex justify-end">
                      <EditarReceitaDialog receita={receita} />
                      <RemoverLancamentoButton
                        tipo="receita"
                        descricao={receita.descricao}
                        isRemovendo={removendoId === receita.id}
                        onConfirmar={() => void handleRemover(receita.id)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <div className="flex items-center justify-between gap-2 border-t px-4 py-3 text-sm">
          <span className="text-muted-foreground">
            {visiveis.length} {visiveis.length === 1 ? 'receita' : 'receitas'}
          </span>
          <span className="font-numeric font-bold tabular-nums">
            Total {formatCurrency(somar(visiveis))}
          </span>
        </div>
      </>
    );
  }

  return (
    <div className="space-y-4">
      <LancamentosToolbar
        tipo="receita"
        competencia={competencia}
        busca={busca}
        onBuscaChange={setBusca}
      />

      <DadosSalvosLabel updatedAt={dataUpdatedAt} isError={isError} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start">
        <div className="min-w-0 overflow-hidden rounded-2xl border bg-card">{conteudo()}</div>
        <PainelCategorias tipo="receita" itens={todas} />
      </div>
    </div>
  );
}
