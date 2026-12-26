'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { DespesaForm } from './DespesaForm';
import { useAtualizarDespesa } from '@/hooks/useDespesas';
import type { CadastrarDespesaRequest, Despesa } from '@/types/despesa';

interface EditarDespesaDialogProps {
  despesa: Despesa;
}

export function EditarDespesaDialog({ despesa }: EditarDespesaDialogProps) {
  const [open, setOpen] = useState(false);
  const atualizar = useAtualizarDespesa();

  function handleSubmit(values: CadastrarDespesaRequest) {
    atualizar.mutate(
      { id: despesa.id, data: values },
      { onSuccess: () => setOpen(false) },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground"
          aria-label="Editar"
          title="Editar"
        >
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Despesa</DialogTitle>
        </DialogHeader>
        <DespesaForm
          despesaAtual={despesa}
          defaultValues={{
            descricao: despesa.descricao,
            valor: despesa.valor,
            categoria: despesa.categoria,
            status: despesa.status,
            competencia: despesa.competencia,
          }}
          onSubmit={handleSubmit}
          isPending={atualizar.isPending}
        />
      </DialogContent>
    </Dialog>
  );
}
