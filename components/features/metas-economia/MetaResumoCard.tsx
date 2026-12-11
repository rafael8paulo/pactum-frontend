'use client';

import Link from 'next/link';
import { CircleCheck, CircleMinus, Target, TrendingUp, TriangleAlert, Trophy } from 'lucide-react';
import { ErrorState } from '@/components/features/layout/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useHistoricoMetas, useProgressoMeta } from '@/hooks/useMetasEconomia';
import { ehCompetenciaPassada } from '@/lib/metas-economia/historico';
import { mensagemPorStatus } from '@/lib/metas-economia/mensagens';
import { cn, formatCompetencia, formatCurrency, getCurrentCompetencia } from '@/lib/utils';
import type { StatusMeta } from '@/types/meta-economia';
import { MarcoCelebracao } from './MarcoCelebracao';
import { MetaProgressoBar } from './MetaProgressoBar';

const SELO: Record<StatusMeta, { icon: typeof Target; classe: string }> = {
  CONCLUIDA: { icon: Trophy, classe: 'bg-pos-tint text-pos' },
  ADIANTADA: { icon: TrendingUp, classe: 'bg-pos-tint text-pos' },
  NO_PLANEJADO: { icon: Target, classe: 'bg-brand-tint text-brand' },
  EM_RISCO: { icon: TriangleAlert, classe: 'bg-neg-tint text-neg' },
};

const MESES_NO_HISTORICO = 2;

interface MetaResumoCardProps {
  competencia: string;
}

/** Card de meta da coluna lateral do Início (desktop). */
export function MetaResumoCard({ competencia }: MetaResumoCardProps) {
  const { data, isLoading, isError, refetch, isRefetching } = useProgressoMeta(competencia);
  const { data: historico } = useHistoricoMetas(Number(competencia.split('-')[0]));
  const href = `/mais/metas-economia?competencia=${competencia}`;
  const passada = ehCompetenciaPassada(competencia, getCurrentCompetencia());

  if (isLoading) return <Skeleton className="h-[220px] w-full rounded-2xl" />;

  if (isError) {
    return (
      <div className="rounded-2xl border bg-card">
        <ErrorState
          title="Não foi possível carregar a meta"
          onRetry={() => void refetch()}
          isRetrying={isRefetching}
        />
      </div>
    );
  }

  if (!data) {
    return (
      <section aria-label="Meta de economia" className="rounded-2xl border bg-card p-5">
        <h2 className="text-[15px] font-semibold">Meta de economia</h2>
        <p className="mt-2 font-semibold">
          {passada
            ? `Nenhuma meta definida para ${formatCompetencia(competencia)}.`
            : 'Quanto você quer guardar neste mês?'}
        </p>
        {!passada && (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              Defina uma meta e acompanhe seu ritmo de economia dia a dia.
            </p>
            <Button asChild className="mt-3 h-11">
              <Link href={href}>Definir meta</Link>
            </Button>
          </>
        )}
      </section>
    );
  }

  const { icon: Icon, classe } = SELO[data.status];
  const { titulo, texto } = mensagemPorStatus(data);
  const anteriores = (historico?.meses ?? [])
    .filter((m) => m.competencia < competencia)
    .sort((a, b) => b.competencia.localeCompare(a.competencia))
    .slice(0, MESES_NO_HISTORICO);

  return (
    <section aria-label="Meta de economia" className="space-y-3 rounded-2xl border bg-card p-5">
      {!passada && (
        <MarcoCelebracao competencia={competencia} marcosAtingidos={data.marcosAtingidos} />
      )}

      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold">Meta de economia</h2>
        <Link href={href} className="text-[13px] font-semibold text-brand hover:underline">
          Gerenciar
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <span className="font-numeric text-3xl font-extrabold tabular-nums">
          {Math.round(data.percentual)}%
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
            classe
          )}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden />
          {titulo}
        </span>
      </div>

      <p className="text-[13px] text-muted-foreground">
        {formatCurrency(data.valorEconomizado)} de {formatCurrency(data.valorMeta)}
      </p>

      <MetaProgressoBar percentual={data.percentual} />

      {data.status !== 'CONCLUIDA' && <p className="text-[13px] text-muted-foreground">{texto}</p>}

      {anteriores.length > 0 && (
        <ul aria-label="Meses anteriores" className="space-y-2 border-t pt-3">
          {anteriores.map((mes) => (
            <li key={mes.competencia} className="flex items-center gap-2 text-[13px]">
              {mes.atingida ? (
                <CircleCheck className="h-4 w-4 text-pos" aria-label="Meta atingida" />
              ) : (
                <CircleMinus className="h-4 w-4 text-muted-foreground" aria-label="Meta não atingida" />
              )}
              <span className="flex-1 text-muted-foreground first-letter:uppercase">
                {formatCompetencia(mes.competencia)}
              </span>
              <span className="font-numeric font-semibold tabular-nums">
                {formatCurrency(mes.valorEconomizado)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
