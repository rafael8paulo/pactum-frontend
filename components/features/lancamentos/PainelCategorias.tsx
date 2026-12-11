import { getCategoriaMeta, type TipoLancamento } from '@/lib/lancamentos/constants';
import { totaisPorCategoria } from '@/lib/lancamentos/totais';
import { formatCurrency } from '@/lib/utils';

interface PainelCategoriasProps {
  tipo: TipoLancamento;
  itens: { valor: number; categoria: string }[];
}

/** Totais do mês por categoria; as barras são proporcionais à maior. */
export function PainelCategorias({ tipo, itens }: PainelCategoriasProps) {
  const totais = totaisPorCategoria(itens);
  if (totais.length === 0) return null;
  const maior = totais[0].total;

  return (
    <section aria-label="Por categoria" className="rounded-2xl border bg-card p-5">
      <h2 className="text-[15px] font-semibold">Por categoria</h2>
      <ul className="mt-3 space-y-2.5">
        {totais.map(({ categoria, total }) => (
          <li key={categoria}>
            <div className="flex items-baseline justify-between gap-2 text-[13px] font-medium">
              <span className="min-w-0 truncate">{getCategoriaMeta(tipo, categoria).label}</span>
              <span className="shrink-0 font-numeric tabular-nums text-muted-foreground">
                {formatCurrency(total)}
              </span>
            </div>
            <div aria-hidden className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full min-w-1.5 rounded-full bg-brand"
                style={{ width: `${(total / maior) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
