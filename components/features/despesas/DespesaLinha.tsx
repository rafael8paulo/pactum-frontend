'use client';

import { RemoverLancamentoButton } from '@/components/features/shared/RemoverLancamentoButton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TableCell, TableRow } from '@/components/ui/table';
import {
  STATUS_BADGE_CLASS,
  STATUS_LABELS,
  STATUS_ORDER,
  getCategoriaMeta,
} from '@/lib/lancamentos/constants';
import { cn, formatCurrency } from '@/lib/utils';
import type { Despesa, StatusDespesa } from '@/types/despesa';
import { EditarDespesaDialog } from './EditarDespesaDialog';

interface DespesaLinhaProps {
  despesa: Despesa;
  /** "Recorrente · forma de pagamento", quando houver. */
  detalhe: string | null;
  /** Telas estreitas: o status vai para baixo do valor, no lugar da coluna própria. */
  compacta: boolean;
  isSelecionada: boolean;
  isSalvandoStatus: boolean;
  isRemovendo: boolean;
  onSelecionar: (despesa: Despesa) => void;
  onStatusChange: (id: string, status: StatusDespesa) => void;
  onRemover: (id: string) => void;
}

export function DespesaLinha({
  despesa,
  detalhe,
  compacta,
  isSelecionada,
  isSalvandoStatus,
  isRemovendo,
  onSelecionar,
  onStatusChange,
  onRemover,
}: DespesaLinhaProps) {
  const categoria = getCategoriaMeta('despesa', despesa.categoria);
  const Icon = categoria.icon;
  const emAberto = despesa.status !== 'PAGA';

  const identificacao = (
    <>
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand"
      >
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{despesa.descricao}</span>
        <span
          className={cn(
            'block truncate text-xs text-muted-foreground',
            !detalhe && 'min-[1400px]:hidden'
          )}
        >
          <span className="min-[1400px]:hidden">
            {categoria.label}
            {detalhe && ' · '}
          </span>
          {detalhe}
        </span>
      </span>
    </>
  );

  const seletorStatus = (
    <Select
      value={despesa.status}
      onValueChange={(value) => onStatusChange(despesa.id, value as StatusDespesa)}
      disabled={isSalvandoStatus}
    >
      <SelectTrigger
        aria-label={`Status de ${despesa.descricao}`}
        className={cn(
          'h-8 w-auto gap-1 rounded-full border-none px-3 text-xs font-semibold',
          STATUS_BADGE_CLASS[despesa.status]
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {STATUS_ORDER.map((s) => (
          <SelectItem key={s} value={s}>
            {STATUS_LABELS[s]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <TableRow className={cn(isSelecionada && 'bg-brand-tint hover:bg-brand-tint')}>
      <TableCell className="max-w-0 py-2.5">
        {emAberto ? (
          <button
            type="button"
            aria-pressed={isSelecionada}
            onClick={() => onSelecionar(despesa)}
            className="flex w-full items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {identificacao}
          </button>
        ) : (
          <div className="flex items-center gap-3">{identificacao}</div>
        )}
      </TableCell>
      <TableCell className="hidden w-40 py-2.5 text-muted-foreground min-[1400px]:table-cell">
        {categoria.label}
      </TableCell>
      {!compacta && <TableCell className="w-32 py-2.5">{seletorStatus}</TableCell>}
      <TableCell className="w-32 whitespace-nowrap py-2.5 text-right font-numeric font-bold tabular-nums">
        {formatCurrency(despesa.valor)}
        {compacta && <div className="mt-1 flex justify-end">{seletorStatus}</div>}
      </TableCell>
      <TableCell className="w-24 py-2.5">
        <div className="flex justify-end">
          <EditarDespesaDialog despesa={despesa} />
          <RemoverLancamentoButton
            tipo="despesa"
            descricao={despesa.descricao}
            isRemovendo={isRemovendo}
            onConfirmar={() => onRemover(despesa.id)}
          />
        </div>
      </TableCell>
    </TableRow>
  );
}
