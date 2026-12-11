'use client';

import { Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { TipoLancamento } from '@/lib/lancamentos/constants';

interface RemoverLancamentoButtonProps {
  tipo: TipoLancamento;
  descricao: string;
  isRemovendo: boolean;
  onConfirmar: () => void;
}

export function RemoverLancamentoButton({
  tipo,
  descricao,
  isRemovendo,
  onConfirmar,
}: RemoverLancamentoButtonProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          aria-label="Remover"
          title="Remover"
          disabled={isRemovendo}
        >
          {isRemovendo ? <Spinner size="sm" /> : <Trash2 className="h-4 w-4" />}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remover {tipo}</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja remover a {tipo} <strong>&ldquo;{descricao}&rdquo;</strong>? Esta
            ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirmar}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Remover
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
