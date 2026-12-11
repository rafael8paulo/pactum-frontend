import { cn } from '@/lib/utils';

interface ColunaAlocacaoProps {
  rotulo: string;
  valor: string;
  detalhe?: React.ReactNode;
  corClasse: string;
}

/** Item da legenda da barra de alocação. */
export function ColunaAlocacao({ rotulo, valor, detalhe, corClasse }: ColunaAlocacaoProps) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-2 text-[13px] text-muted-foreground">
        <span aria-hidden className={cn('h-2.5 w-2.5 shrink-0 rounded-[3px]', corClasse)} />
        {rotulo}
      </dt>
      <dd className="mt-1 font-numeric text-xl font-bold tabular-nums">{valor}</dd>
      {detalhe && <dd className="text-xs text-muted-foreground">{detalhe}</dd>}
    </div>
  );
}
