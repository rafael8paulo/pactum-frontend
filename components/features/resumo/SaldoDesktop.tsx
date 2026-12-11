'use client';

import Link from 'next/link';
import { Target } from 'lucide-react';
import { DadosSalvosLabel } from '@/components/features/layout/DadosSalvosLabel';
import { Skeleton } from '@/components/ui/skeleton';
import { useDespesas } from '@/hooks/useDespesas';
import { useProgressoMeta } from '@/hooks/useMetasEconomia';
import { useResumoMensal } from '@/hooks/useResumo';
import { saldoDisponivelAposMeta } from '@/lib/metas-economia/disponivel';
import { calcularAlocacao, situacaoDoMes } from '@/lib/resumo/alocacao';
import { cn, formatCurrency, percentualComprometido } from '@/lib/utils';
import { ColunaAlocacao } from './ColunaAlocacao';

interface SaldoDesktopProps {
  competencia: string;
}

/** Apresentação desktop do mês: saldo e divisão da receita. (Mobile usa `SaldoHero`.) */
export function SaldoDesktop({ competencia }: SaldoDesktopProps) {
  const { data, isLoading, isError, dataUpdatedAt } = useResumoMensal(competencia);
  const { data: progresso } = useProgressoMeta(competencia);
  const { data: lista } = useDespesas(competencia);

  if (isLoading) {
    return <Skeleton className="h-[180px] w-full rounded-2xl" />;
  }

  if (!data) {
    return (
      <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
        Resumo indisponível no momento.
      </div>
    );
  }

  const meta = progresso?.valorMeta ?? 0;
  const alocacao = calcularAlocacao(data.totalReceitas, data.totalDespesas, meta);
  const pct = percentualComprometido(data.totalReceitas, data.totalDespesas);
  const disponivel = progresso ? saldoDisponivelAposMeta(progresso) : null;
  const mes = situacaoDoMes(competencia);
  const largura = (valor: number) => `${alocacao.base > 0 ? (valor / alocacao.base) * 100 : 0}%`;
  const quantidade = lista?.despesas.length;
  const faltaMeta = alocacao.falta > 0;

  return (
    <section aria-label="Resumo do mês" className="rounded-2xl border bg-card p-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)] xl:gap-8">
        <div>
          <h2 className="text-sm font-medium text-muted-foreground">Saldo do mês</h2>
          <p
            className={cn(
              'mt-1 font-numeric text-5xl font-extrabold tracking-tight tabular-nums',
              data.saldo > 0 && 'text-pos',
              data.saldo < 0 && 'text-neg'
            )}
          >
            {formatCurrency(data.saldo)}
          </p>
          {disponivel && (
            <div
              className={cn(
                'mt-3 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg px-3 py-2 text-[13px] font-semibold',
                disponivel.situacao === 'negativo' ? 'bg-neg-tint text-neg' : 'bg-brand-tint text-brand'
              )}
            >
              <Target className="h-3.5 w-3.5" aria-hidden />
              <span>Disponível após a meta</span>
              <span className="font-numeric tabular-nums">{formatCurrency(disponivel.valor)}</span>
              {disponivel.situacao === 'negativo' && (
                <span className="basis-full text-xs">Saldo abaixo da meta</span>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold">
              Para onde vai a receita de {formatCurrency(data.totalReceitas)}
            </h2>
            <span className="text-[13px] font-medium text-muted-foreground">{pct}% comprometido</span>
          </div>
          <div
            className="mt-3 flex h-7 gap-0.5 overflow-hidden rounded-lg bg-muted"
            role="img"
            aria-label={`${pct}% da receita comprometida com despesas`}
          >
            <div className="h-full bg-neg" style={{ width: largura(alocacao.despesas) }} />
            <div className="h-full bg-brand" style={{ width: largura(alocacao.guardado) }} />
            <div className="h-full bg-pos/40" style={{ width: largura(alocacao.livre) }} />
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-4">
            <ColunaAlocacao
              rotulo="Despesas"
              valor={formatCurrency(data.totalDespesas)}
              detalhe={
                quantidade === undefined
                  ? null
                  : `${quantidade} ${quantidade === 1 ? 'lançamento' : 'lançamentos'}`
              }
              corClasse="bg-neg"
            />
            <ColunaAlocacao
              rotulo="Guardar (meta)"
              valor={progresso ? formatCurrency(meta) : 'Sem meta'}
              detalhe={
                progresso ? (
                  data.totalReceitas > 0 &&
                  `${Math.round((meta / data.totalReceitas) * 100)}% da receita`
                ) : (
                  <Link
                    href={`/mais/metas-economia?competencia=${competencia}`}
                    className="font-semibold text-brand hover:underline"
                  >
                    Definir meta
                  </Link>
                )
              }
              corClasse="bg-brand"
            />
            <ColunaAlocacao
              rotulo={faltaMeta ? 'Falta para a meta' : 'Livre para gastar'}
              valor={formatCurrency(faltaMeta ? alocacao.falta : alocacao.livre)}
              detalhe={
                !faltaMeta && alocacao.livre > 0 && mes.quando === 'atual'
                  ? `${formatCurrency(alocacao.livre / mes.diasRestantes)} por dia`
                  : null
              }
              corClasse="bg-pos/40"
            />
          </dl>
        </div>
      </div>
      <div className="mt-3 empty:hidden">
        <DadosSalvosLabel updatedAt={dataUpdatedAt} isError={isError} />
      </div>
    </section>
  );
}
