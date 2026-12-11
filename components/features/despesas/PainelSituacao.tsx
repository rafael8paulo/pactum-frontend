import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { totaisPorStatus } from '@/lib/lancamentos/totais';
import { formatCurrency } from '@/lib/utils';
import type { Despesa } from '@/types/despesa';

interface PainelSituacaoProps {
  despesas: Despesa[];
  /** Despesa em aberto escolhida na lista. */
  selecionada?: Despesa;
  isSalvando: boolean;
  onMarcarPaga: (despesa: Despesa) => void;
}

export function PainelSituacao({
  despesas,
  selecionada,
  isSalvando,
  onMarcarPaga,
}: PainelSituacaoProps) {
  const totais = totaisPorStatus(despesas);
  const largura = (valor: number) => `${totais.total > 0 ? (valor / totais.total) * 100 : 0}%`;
  const pctPago = totais.total > 0 ? Math.round((totais.PAGA / totais.total) * 100) : 0;

  return (
    <section aria-label="Situação do mês" className="rounded-2xl border bg-card p-5">
      <h2 className="text-[13px] font-medium text-muted-foreground">Falta pagar</h2>
      <p className="mt-1 font-numeric text-3xl font-extrabold tabular-nums">
        {formatCurrency(totais.emAberto)}
      </p>
      <div aria-hidden className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-pos" style={{ width: largura(totais.PAGA) }} />
        <div className="h-full bg-brand" style={{ width: largura(totais.AGENDADA) }} />
        <div className="h-full bg-warn" style={{ width: largura(totais.PENDENTE) }} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {formatCurrency(totais.PAGA)} de {formatCurrency(totais.total)} já pagos ({pctPago}%)
      </p>

      {selecionada ? (
        <Button
          className="mt-3 h-10 w-full gap-2 bg-brand text-brand-foreground hover:bg-brand/90"
          disabled={isSalvando}
          onClick={() => onMarcarPaga(selecionada)}
        >
          {isSalvando ? <Spinner size="sm" /> : <Check className="h-4 w-4 shrink-0" aria-hidden />}
          <span className="truncate">Marcar {selecionada.descricao} como paga</span>
        </Button>
      ) : (
        totais.emAberto > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            Clique em uma despesa em aberto para marcá-la como paga.
          </p>
        )
      )}
    </section>
  );
}
