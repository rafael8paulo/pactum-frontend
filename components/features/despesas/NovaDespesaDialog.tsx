'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { DespesaForm } from './DespesaForm';
import { useCadastrarDespesa } from '@/hooks/useDespesas';
import type { CadastrarDespesaRequest } from '@/types/despesa';

interface NovaDespesaDialogProps {
  competenciaAtual: string;
}

export function NovaDespesaDialog({ competenciaAtual }: NovaDespesaDialogProps) {
  const [open, setOpen] = useState(false);
  const cadastrar = useCadastrarDespesa();

  function handleSubmit(values: CadastrarDespesaRequest) {
    cadastrar.mutate(values, {
      onSuccess: () => setOpen(false),
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Nova Despesa</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova Despesa</DialogTitle>
        </DialogHeader>
        <DespesaForm
          defaultValues={{ competencia: competenciaAtual, status: 'PENDENTE' }}
          onSubmit={handleSubmit}
          isPending={cadastrar.isPending}
        />
      </DialogContent>
    </Dialog>
  );
}
