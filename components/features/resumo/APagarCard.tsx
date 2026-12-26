'use client';

import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { useAtualizarStatusDespesa, useDespesas } from '@/hooks/useDespesas';
import {
  estaVencida,
  formatarVencimentoCurto,
  ordenarAPagar,
} from '@/lib/despesas/vencimento';
import { STATUS_LABELS, STATUS_TEXT_CLASS } from '@/lib/lancamentos/constants';
import { somar } from '@/lib/lancamentos/totais';
import { cn, formatCurrency } from '@/lib/utils';

const MAXIMO_VISIVEL = 4;

interface APagarCardProps {
  competencia: string;
}

/** Despesas pendentes e agendadas do mês, com pagamento em um clique. */
export function APagarCard({ competencia }: APagarCardProps) {
  const { data, isLoading } = useDespesas(competencia);
  const atualizarStatus = useAtualizarStatusDespesa();

  if (isLoading) return <Skeleton className="h-[220px] w-full rounded-2xl" />;

  const abertas = ordenarAPagar(data?.despesas ?? []);

  return (
    <section aria-label="A pagar" className="rounded-2xl border bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold">A pagar</h2>
        {data && (
          <span className="font-numeric text-lg font-bold tabular-nums text-warn">
            {formatCurrency(somar(abertas))}
          </span>
        )}
      </div>

      {!data ? (
        <p className="mt-3 text-sm text-muted-foreground">Despesas indisponíveis no momento.</p>
      ) : abertas.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Nada a pagar neste mês.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {abertas.slice(0, MAXIMO_VISIVEL).map((despesa) => {
            const salvando =
              atualizarStatus.isPending && atualizarStatus.variables?.id === despesa.id;
            const vencida = estaVencida(despesa);
            return (
              <li key={despesa.id} className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label={`Marcar ${despesa.descricao} como paga`}
                  title="Marcar como paga"
                  disabled={salvando}
                  onClick={() => atualizarStatus.mutate({ id: despesa.id, status: 'PAGA' })}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-muted-foreground transition-colors hover:border-pos hover:bg-pos-tint hover:text-pos focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {salvando ? <Spinner size="sm" /> : <Check className="h-4 w-4" aria-hidden />}
                </button>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{despesa.descricao}</span>
                  <span
                    className={cn(
                      'block text-xs font-medium',
                      vencida ? 'text-neg' : STATUS_TEXT_CLASS[despesa.status]
                    )}
                  >
                    {vencida ? 'Vencida' : STATUS_LABELS[despesa.status]}
                    {despesa.dataVencimento &&
                      ` · Venc. ${formatarVencimentoCurto(despesa.dataVencimento)}`}
                  </span>
                </span>
                <span className="shrink-0 font-numeric text-sm font-semibold tabular-nums">
                  {formatCurrency(despesa.valor)}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {abertas.length > 0 && (
        <Link
          href={`/lancamentos?tipo=despesa&competencia=${competencia}`}
          className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline"
        >
          {abertas.length > MAXIMO_VISIVEL
            ? `Ver as ${abertas.length} em Lançamentos`
            : 'Ver em Lançamentos'}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      )}
    </section>
  );
}
