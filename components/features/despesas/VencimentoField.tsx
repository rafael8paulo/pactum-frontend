'use client';

import { useEffect } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useVencimentoPadrao } from '@/hooks/useDespesas';
import { usaPadrao, vencimentoExibido, type VencimentoAtual } from '@/lib/despesas/vencimento';
import { getErrorMessage } from '@/lib/api/error';
import { COMPETENCIA_REGEX } from '@/lib/validacao';

interface VencimentoFieldProps {
  /** Despesa em edição; ausente na criação. */
  atual?: VencimentoAtual;
  contaRecorrenteId?: string | null;
  inputClassName?: string;
}

/**
 * Campo "Vencimento". O valor do formulário fica `null` até o usuário mexer: o padrão
 * consultado na API é só exibição e não é enviado. Deve estar dentro de um `<Form>`
 * com os campos `competencia` e `dataVencimento`.
 */
export function VencimentoField({ atual, contaRecorrenteId, inputClassName }: VencimentoFieldProps) {
  const { control } = useFormContext<{ competencia: string; dataVencimento?: string | null }>();
  const competencia = useWatch({ control, name: 'competencia' });
  const valorCampo = useWatch({ control, name: 'dataVencimento' });

  const consultar =
    COMPETENCIA_REGEX.test(competencia) && usaPadrao({ valorCampo, competencia, atual });
  const padrao = useVencimentoPadrao(competencia, contaRecorrenteId, consultar);
  const indisponivel = consultar && !padrao.data && (padrao.isError || padrao.isPaused);

  useEffect(() => {
    if (padrao.error) toast.error(getErrorMessage(padrao.error), { id: 'vencimento-padrao' });
  }, [padrao.error]);

  return (
    <FormField
      control={control}
      name="dataVencimento"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Vencimento</FormLabel>
          <FormControl>
            <Input
              type="date"
              className={inputClassName}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              onChange={(e) => field.onChange(e.target.value)}
              value={vencimentoExibido({
                valorCampo: field.value,
                competencia,
                atual,
                padrao: padrao.data?.dataVencimento,
              })}
            />
          </FormControl>
          {consultar && padrao.isFetching && !padrao.data && (
            <FormDescription aria-live="polite">Buscando a data padrão…</FormDescription>
          )}
          {indisponivel && (
            <FormDescription aria-live="polite">
              Data padrão indisponível. Se ficar em branco, ela é definida ao salvar.
            </FormDescription>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
