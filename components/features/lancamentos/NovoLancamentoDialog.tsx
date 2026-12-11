'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus } from 'lucide-react';
import { DespesaForm } from '@/components/features/despesas/DespesaForm';
import { ReceitaForm } from '@/components/features/receitas/ReceitaForm';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useCadastrarDespesa } from '@/hooks/useDespesas';
import { useCadastrarReceita } from '@/hooks/useReceitas';
import type { TipoLancamento } from '@/lib/lancamentos/constants';
import { getCurrentCompetencia } from '@/lib/utils';
import { useQuickAdd } from './QuickAddProvider';

/** Ação primária da Sidebar (desktop): cadastra despesa ou receita de qualquer tela. */
export function NovoLancamentoDialog() {
  const { tipoInicial } = useQuickAdd();
  const competencia = useSearchParams().get('competencia') ?? getCurrentCompetencia();
  const [open, setOpen] = useState(false);
  const [tipo, setTipo] = useState<TipoLancamento>(tipoInicial);
  const cadastrarDespesa = useCadastrarDespesa();
  const cadastrarReceita = useCadastrarReceita();

  function handleOpenChange(next: boolean) {
    if (next) setTipo(tipoInicial);
    setOpen(next);
  }

  const fechar = { onSuccess: () => setOpen(false) };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="h-11 w-full gap-2 rounded-xl bg-brand font-semibold text-brand-foreground hover:bg-brand/90">
          <Plus className="h-[18px] w-[18px]" aria-hidden />
          Novo lançamento
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{tipo === 'despesa' ? 'Nova Despesa' : 'Nova Receita'}</DialogTitle>
        </DialogHeader>
        <SegmentedControl<TipoLancamento>
          aria-label="Tipo do novo lançamento"
          value={tipo}
          onValueChange={setTipo}
          options={[
            { value: 'despesa', label: 'Despesa' },
            { value: 'receita', label: 'Receita' },
          ]}
        />
        {tipo === 'despesa' ? (
          <DespesaForm
            key="despesa"
            defaultValues={{ competencia, status: 'PENDENTE' }}
            onSubmit={(values) => cadastrarDespesa.mutate(values, fechar)}
            isPending={cadastrarDespesa.isPending}
          />
        ) : (
          <ReceitaForm
            key="receita"
            defaultValues={{ competencia }}
            onSubmit={(values) => cadastrarReceita.mutate(values, fechar)}
            isPending={cadastrarReceita.isPending}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
