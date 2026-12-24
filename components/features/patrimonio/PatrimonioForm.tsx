'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { competenciaSchema, textoObrigatorio, valorSchema } from '@/lib/validacao';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

const patrimonioSchema = z.object({
  descricao: textoObrigatorio('Descrição é obrigatória'),
  valor: valorSchema,
  competencia: competenciaSchema,
});

export type PatrimonioFormValues = z.infer<typeof patrimonioSchema>;

interface PatrimonioFormProps {
  defaultValues?: Partial<PatrimonioFormValues>;
  onSubmit: (values: PatrimonioFormValues) => void;
  isPending: boolean;
}

export function PatrimonioForm({ defaultValues, onSubmit, isPending }: PatrimonioFormProps) {
  const form = useForm<PatrimonioFormValues>({
    resolver: zodResolver(patrimonioSchema),
    defaultValues: {
      descricao: '',
      valor: 0,
      competencia: '',
      ...defaultValues,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="descricao"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descrição</FormLabel>
              <FormControl>
                <Input placeholder="Ex: Apartamento, Carro, Tesouro Direto…" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="valor"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Valor (R$)</FormLabel>
              <FormControl>
                <CurrencyInput
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  name={field.name}
                  disabled={field.disabled}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="competencia"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Competência</FormLabel>
              <FormControl>
                <Input placeholder="AAAA-MM (ex: 2025-07)" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={isPending} className="w-full">
          {isPending ? <Spinner size="sm" /> : 'Salvar'}
        </Button>
      </form>
    </Form>
  );
}
