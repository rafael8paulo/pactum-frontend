'use client';

import { Suspense, useMemo, useState } from 'react';
import { DadosSalvosLabel } from '@/components/features/layout/DadosSalvosLabel';
import { EmptyState } from '@/components/features/layout/EmptyState';
import { ErrorState } from '@/components/features/layout/ErrorState';
import { TableSkeleton } from '@/components/features/layout/TableSkeleton';
import { AdicionarLancamentoAction } from '@/components/features/lancamentos/AdicionarLancamentoAction';
import { LancamentosToolbar } from '@/components/features/lancamentos/LancamentosToolbar';
import { PainelCategorias } from '@/components/features/lancamentos/PainelCategorias';
import { SortButton } from '@/components/features/shared/SortButton';
import { SortableTableHead } from '@/components/features/shared/SortableTableHead';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useContextoLancamento } from '@/hooks/useContextoLancamento';
import { useAtualizarStatusDespesa, useDespesas, useRemoverDespesa } from '@/hooks/useDespesas';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useSortableData } from '@/hooks/useSortableData';
import { compararVencimento } from '@/lib/despesas/vencimento';
import { correspondeBusca } from '@/lib/lancamentos/busca';
import { STATUS_LABELS_PLURAL, STATUS_ORDER, STATUS_TEXT_CLASS } from '@/lib/lancamentos/constants';
import { fromDespesa } from '@/lib/lancamentos/item';
import { somar } from '@/lib/lancamentos/totais';
import { cn, formatCompetencia, formatCurrency } from '@/lib/utils';
import type { Despesa, DespesaFilters as FiltersType, StatusDespesa } from '@/types/despesa';
import { DespesaFilters } from './DespesaFilters';
import { DespesaLinha } from './DespesaLinha';
import { PainelSituacao } from './PainelSituacao';

interface DespesaDesktopViewProps {
  competencia: string;
  filters?: FiltersType;
}

export function DespesaDesktopView({ competencia, filters }: DespesaDesktopViewProps) {
  // Status é filtrado no cliente; categoria vai para a API.
  const statusFiltro = filters?.status;
  const categoria = filters?.categoria;
  const lista = useDespesas(competencia, categoria ? { categoria } : undefined);
  // O painel lateral resume o mês inteiro, independentemente dos filtros.
  const mes = useDespesas(competencia);
  const atualizarStatus = useAtualizarStatusDespesa();
  const remover = useRemoverDespesa();
  const contextoDe = useContextoLancamento();
  const compacta = useMediaQuery('(min-width: 1024px)') === false;
  // Abaixo disso, uma coluna própria espremeria a descrição: o vencimento vai para baixo dela.
  const colunaVencimento = useMediaQuery('(min-width: 1600px)') === true;
  const colunas = 4 + (compacta ? 0 : 1) + (colunaVencimento ? 1 : 0);

  const [busca, setBusca] = useState('');
  const [selecionadaId, setSelecionadaId] = useState<string | null>(null);
  const [removendoId, setRemovendoId] = useState<string | null>(null);

  const visiveis = useMemo(
    () =>
      (lista.data?.despesas ?? [])
        .filter(
          (d) => (!statusFiltro || d.status === statusFiltro) && correspondeBusca(d.descricao, busca)
        )
        // ordem base: desempata pela descrição a ordenação estável aplicada por cima
        .sort(compararVencimento),
    [lista.data, statusFiltro, busca]
  );
  const { sortedData, sortConfig, requestSort } = useSortableData<Despesa>(visiveis, {
    key: 'dataVencimento',
    direction: 'asc',
  });

  const todas = mes.data?.despesas ?? [];
  const selecionada = visiveis.find((d) => d.id === selecionadaId && d.status !== 'PAGA');
  const isSalvando = (id: string) =>
    atualizarStatus.isPending && atualizarStatus.variables?.id === id;

  function detalheDe(despesa: Despesa): string | null {
    if (!despesa.contaRecorrenteId) return null;
    return ['Recorrente', contextoDe(fromDespesa(despesa))].filter(Boolean).join(' · ');
  }

  async function handleRemover(id: string) {
    setRemovendoId(id);
    try {
      await remover.mutateAsync(id);
    } finally {
      setRemovendoId(null);
    }
  }

  const alterarStatus = (id: string, status: StatusDespesa) =>
    atualizarStatus.mutate({ id, status });

  function conteudo() {
    if (lista.isLoading) return <TableSkeleton />;

    if (lista.isError && !lista.data) {
      return <ErrorState onRetry={() => void lista.refetch()} isRetrying={lista.isRefetching} />;
    }

    if (!lista.data?.despesas.length && !categoria) {
      return (
        <EmptyState
          title={`Nenhuma despesa em ${formatCompetencia(competencia)}`}
          message="Registre a primeira despesa deste mês."
        >
          <AdicionarLancamentoAction tipo="despesa" competencia={competencia} />
        </EmptyState>
      );
    }

    if (!visiveis.length) {
      return (
        <EmptyState
          title={`Nenhuma despesa em ${formatCompetencia(competencia)}`}
          message="Nenhuma despesa corresponde aos filtros ativos."
        />
      );
    }

    return (
      <>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <SortButton<Despesa>
                    label="Descrição"
                    sortKey="descricao"
                    sortConfig={sortConfig}
                    onSort={requestSort}
                  />
                  {!colunaVencimento && (
                    <SortButton<Despesa>
                      label="Vencimento"
                      sortKey="dataVencimento"
                      sortConfig={sortConfig}
                      onSort={requestSort}
                    />
                  )}
                </div>
              </TableHead>
              <SortableTableHead<Despesa>
                label="Categoria"
                sortKey="categoria"
                sortConfig={sortConfig}
                onSort={requestSort}
                className="hidden min-[1400px]:table-cell"
              />
              {!compacta && <TableHead>Status</TableHead>}
              {colunaVencimento && (
                <SortableTableHead<Despesa>
                  label="Vencimento"
                  sortKey="dataVencimento"
                  sortConfig={sortConfig}
                  onSort={requestSort}
                />
              )}
              <SortableTableHead<Despesa>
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
          {STATUS_ORDER.map((status) => {
            const grupo = sortedData.filter((d) => d.status === status);
            if (!grupo.length) return null;
            return (
              <TableBody key={status} aria-label={STATUS_LABELS_PLURAL[status]}>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableCell
                    colSpan={colunas}
                    className={cn('py-2 text-xs font-bold', STATUS_TEXT_CLASS[status])}
                  >
                    <div className="flex justify-between gap-2">
                      <span>
                        {STATUS_LABELS_PLURAL[status]} · {grupo.length}
                      </span>
                      <span className="font-numeric tabular-nums">
                        {formatCurrency(somar(grupo))}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
                {grupo.map((despesa) => (
                  <DespesaLinha
                    key={despesa.id}
                    despesa={despesa}
                    detalhe={detalheDe(despesa)}
                    compacta={compacta}
                    colunaVencimento={colunaVencimento}
                    isSelecionada={selecionada?.id === despesa.id}
                    isSalvandoStatus={isSalvando(despesa.id)}
                    isRemovendo={removendoId === despesa.id}
                    onSelecionar={(d) => setSelecionadaId(d.id === selecionadaId ? null : d.id)}
                    onStatusChange={alterarStatus}
                    onRemover={(id) => void handleRemover(id)}
                  />
                ))}
              </TableBody>
            );
          })}
        </Table>
        <div className="flex items-center justify-between gap-2 border-t px-4 py-3 text-sm">
          <span className="text-muted-foreground">
            {visiveis.length} {visiveis.length === 1 ? 'despesa' : 'despesas'}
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
        tipo="despesa"
        competencia={competencia}
        busca={busca}
        onBuscaChange={setBusca}
      >
        <Suspense>
          <DespesaFilters />
        </Suspense>
      </LancamentosToolbar>

      <DadosSalvosLabel updatedAt={lista.dataUpdatedAt} isError={lista.isError} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start">
        <div className="min-w-0 overflow-hidden rounded-2xl border bg-card">{conteudo()}</div>
        {todas.length > 0 && (
          <div className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-1">
            <PainelSituacao
              despesas={todas}
              selecionada={selecionada}
              isSalvando={!!selecionada && isSalvando(selecionada.id)}
              onMarcarPaga={(d) => {
                alterarStatus(d.id, 'PAGA');
                setSelecionadaId(null);
              }}
            />
            <PainelCategorias tipo="despesa" itens={todas} />
          </div>
        )}
      </div>
    </div>
  );
}
