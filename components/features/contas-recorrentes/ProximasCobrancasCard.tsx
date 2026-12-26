'use client';

import { useId, useState } from 'react';
import { useProximasCobrancas } from '@/hooks/useContasRecorrentes';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Skeleton } from '@/components/ui/skeleton';
import { DadosSalvosLabel } from '@/components/features/layout/DadosSalvosLabel';
import { ErrorState } from '@/components/features/layout/ErrorState';
import {
  PRAZOS,
  PRAZO_PADRAO,
  ehHoje,
  estadoDoQuadro,
  formatarDataCobranca,
  mensagemSemCobrancas,
  textoQuantidade,
  type Prazo,
} from '@/lib/contas-recorrentes/proximas-cobrancas';
import { cn, formatCurrency } from '@/lib/utils';
import type { ProximaCobranca } from '@/types/resumo-assinaturas';

const OPCOES = PRAZOS.map((dias) => ({ value: String(dias), label: `${dias} dias` }));

/** Quadro único (celular e computador) das cobranças previstas no prazo escolhido. */
export function ProximasCobrancasCard({ className }: { className?: string }) {
  const tituloId = useId();
  const online = useOnlineStatus();
  const [prazo, setPrazo] = useState<Prazo>(PRAZO_PADRAO);
  const { data, isError, errorUpdateCount, fetchStatus, dataUpdatedAt, refetch } =
    useProximasCobrancas(prazo);

  const estado = estadoDoQuadro({
    quantidade: data?.quantidade,
    isError,
    errorUpdateCount,
    fetchStatus,
  });
  const buscando = fetchStatus === 'fetching';

  return (
    <section
      aria-labelledby={tituloId}
      aria-busy={estado === 'carregando'}
      className={cn(
        'min-w-0 rounded-2xl border bg-card p-5 text-card-foreground md:rounded-lg md:p-6 md:shadow-sm',
        className
      )}
    >
      <h2 id={tituloId} className="text-sm font-medium text-muted-foreground">
        Próximas cobranças
      </h2>

      <div className="mt-3">
        <SegmentedControl
          aria-label="Prazo"
          value={String(prazo)}
          onValueChange={(valor) => setPrazo(Number(valor) as Prazo)}
          options={OPCOES}
          className="[&>button]:whitespace-nowrap [&>button]:px-1"
        />
      </div>

      {data && (!online || isError) && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <DadosSalvosLabel updatedAt={dataUpdatedAt} isError={isError} className="px-0" />
          <Button
            variant="outline"
            className="ml-auto h-11 shrink-0"
            onClick={() => refetch()}
            disabled={buscando}
          >
            Tentar novamente
          </Button>
        </div>
      )}

      {/* Sempre montada, para que a troca de quantidade e total seja anunciada. */}
      <div aria-live="polite">
        {data && (
          <div className="mt-3">
            <p className="text-sm text-muted-foreground">{textoQuantidade(data.quantidade)}</p>
            <p className="font-numeric text-3xl font-bold tabular-nums">
              {formatCurrency(data.total)}
            </p>
          </div>
        )}
      </div>

      {estado === 'lista' && data && <ListaCobrancas itens={data.proximasCobrancas} />}

      {estado === 'vazio' && (
        <p className="mt-2 text-sm text-muted-foreground">{mensagemSemCobrancas(prazo)}</p>
      )}

      {estado === 'erro' && (
        <div className="mt-3 [&>div]:py-4">
          <ErrorState onRetry={() => refetch()} isRetrying={buscando} />
        </div>
      )}

      {estado === 'carregando' && (
        <div className="mt-3 space-y-2">
          <span className="sr-only" role="status">
            Carregando próximas cobranças
          </span>
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-40 max-w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}
    </section>
  );
}

function ListaCobrancas({ itens }: { itens: ProximaCobranca[] }) {
  return (
    // Focável para que a rolagem interna funcione pelo teclado.
    <ul
      tabIndex={0}
      aria-label="Cobranças previstas"
      className="mt-3 max-h-64 divide-y overflow-y-auto rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {itens.map((item) => (
        <li
          // A mesma conta se repete dentro do prazo: a data completa a chave.
          key={`${item.contaRecorrenteId}-${item.proximaCobranca}`}
          className="flex items-center justify-between gap-3 py-2.5 pr-1"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium leading-5" title={item.descricao}>
              {item.descricao}
            </p>
            <p className="flex items-center gap-2 text-xs leading-4 text-muted-foreground">
              {formatarDataCobranca(item.proximaCobranca)}
              {ehHoje(item.proximaCobranca) && (
                <Badge variant="outline" className="px-2 py-0 text-[11px] leading-4">
                  Hoje
                </Badge>
              )}
            </p>
          </div>
          <span className="shrink-0 font-numeric text-sm font-medium tabular-nums">
            {formatCurrency(item.valorPadrao)}
          </span>
        </li>
      ))}
    </ul>
  );
}
