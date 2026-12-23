'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useFormasPagamento } from '@/hooks/useFormasPagamento';
import type { CategoriaDespesa } from '@/types/despesa';
import type { FrequenciaCobranca } from '@/types/conta-recorrente';

const COMPETENCIA_REGEX = /^\d{4}-\d{2}$/;
const NENHUMA_FORMA_PAGAMENTO = 'nenhuma';
// Mesmos limites da API (ContaRecorrente.validarLimiteDeVigencia).
const VIGENCIA_MINIMA = '2000-01';
const VIGENCIA_MAXIMA = '2100-12';
const MAXIMO_COMPETENCIAS_VIGENCIA = 600;
const MENSAGEM_FORA_DO_INTERVALO = `Competência deve estar entre ${VIGENCIA_MINIMA} e ${VIGENCIA_MAXIMA}`;

function dentroDoIntervalo(competencia: string): boolean {
  return competencia >= VIGENCIA_MINIMA && competencia <= VIGENCIA_MAXIMA;
}

function contarCompetencias(inicio: string, fim: string): number {
  const [anoInicio, mesInicio] = inicio.split('-').map(Number);
  const [anoFim, mesFim] = fim.split('-').map(Number);
  return (anoFim - anoInicio) * 12 + (mesFim - mesInicio) + 1;
}

const contaRecorrenteSchema = z
  .object({
    descricao: z.string().min(1, 'Descrição é obrigatória'),
    valorPadrao: z.number().positive('Valor deve ser maior que zero'),
    categoria: z.enum([
      'FINANCIAMENTO',
      'CARTAO_CREDITO',
      'EDUCACAO',
      'SERVICOS',
      'LAZER',
      'IMPOSTO',
      'OUTROS',
    ] as [CategoriaDespesa, ...CategoriaDespesa[]]),
    diaVencimento: z
      .number()
      .int()
      .min(1, 'Dia deve ser entre 1 e 31')
      .max(31, 'Dia deve ser entre 1 e 31')
      .optional(),
    competenciaInicio: z
      .string()
      .regex(COMPETENCIA_REGEX, 'Formato: AAAA-MM')
      .refine((v) => !COMPETENCIA_REGEX.test(v) || dentroDoIntervalo(v), MENSAGEM_FORA_DO_INTERVALO),
    competenciaFim: z.string().optional(),
    frequencia: z.enum(['SEMANAL', 'MENSAL', 'TRIMESTRAL', 'ANUAL'] as [
      FrequenciaCobranca,
      ...FrequenciaCobranca[],
    ]),
    dataBaseCobranca: z.string().min(1, 'Data da primeira cobrança é obrigatória'),
    formaPagamentoId: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.competenciaFim) {
      if (!COMPETENCIA_REGEX.test(data.competenciaFim)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Formato: AAAA-MM',
          path: ['competenciaFim'],
        });
      } else if (data.competenciaFim < data.competenciaInicio) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Competência fim deve ser igual ou posterior à competência início',
          path: ['competenciaFim'],
        });
      } else if (!dentroDoIntervalo(data.competenciaFim)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: MENSAGEM_FORA_DO_INTERVALO,
          path: ['competenciaFim'],
        });
      } else if (
        contarCompetencias(data.competenciaInicio, data.competenciaFim) > MAXIMO_COMPETENCIAS_VIGENCIA
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `A vigência deve ter no máximo ${MAXIMO_COMPETENCIAS_VIGENCIA} meses`,
          path: ['competenciaFim'],
        });
      }
    }

    if (data.dataBaseCobranca && COMPETENCIA_REGEX.test(data.competenciaInicio)) {
      const mesDataBase = data.dataBaseCobranca.slice(0, 7);
      if (mesDataBase !== data.competenciaInicio) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Data da primeira cobrança deve estar dentro do mês da competência início',
          path: ['dataBaseCobranca'],
        });
      }
    }
  });

export type ContaRecorrenteFormValues = z.infer<typeof contaRecorrenteSchema>;

const CATEGORIAS: { value: CategoriaDespesa; label: string }[] = [
  { value: 'FINANCIAMENTO', label: 'Financiamento' },
  { value: 'CARTAO_CREDITO', label: 'Cartão de Crédito' },
  { value: 'EDUCACAO', label: 'Educação' },
  { value: 'SERVICOS', label: 'Serviços' },
  { value: 'LAZER', label: 'Lazer' },
  { value: 'IMPOSTO', label: 'Imposto' },
  { value: 'OUTROS', label: 'Outros' },
];

const FREQUENCIAS: { value: FrequenciaCobranca; label: string }[] = [
  { value: 'SEMANAL', label: 'Semanal' },
  { value: 'MENSAL', label: 'Mensal' },
  { value: 'TRIMESTRAL', label: 'Trimestral' },
  { value: 'ANUAL', label: 'Anual' },
];

interface ContaRecorrenteFormProps {
  defaultValues?: Partial<ContaRecorrenteFormValues>;
  onSubmit: (values: ContaRecorrenteFormValues) => void;
  isPending: boolean;
}

export function ContaRecorrenteForm({
  defaultValues,
  onSubmit,
  isPending,
}: ContaRecorrenteFormProps) {
  const { data: formasPagamento } = useFormasPagamento();

  const form = useForm<ContaRecorrenteFormValues>({
    resolver: zodResolver(contaRecorrenteSchema),
    defaultValues: {
      descricao: '',
      valorPadrao: 0,
      categoria: 'OUTROS',
      diaVencimento: undefined,
      competenciaInicio: '',
      competenciaFim: undefined,
      frequencia: 'MENSAL',
      dataBaseCobranca: '',
      formaPagamentoId: undefined,
      ...defaultValues,
    },
  });

  function handleFormSubmit(values: ContaRecorrenteFormValues) {
    onSubmit({
      ...values,
      competenciaFim: values.competenciaFim || undefined,
      formaPagamentoId:
        !values.formaPagamentoId || values.formaPagamentoId === NENHUMA_FORMA_PAGAMENTO
          ? undefined
          : values.formaPagamentoId,
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="descricao"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descrição</FormLabel>
              <FormControl>
                <Input placeholder="Ex: Financiamento do apartamento" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="valorPadrao"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Valor padrão (R$)</FormLabel>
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
          name="categoria"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Categoria</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {CATEGORIAS.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="frequencia"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Frequência de cobrança</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a frequência" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {FREQUENCIAS.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="formaPagamentoId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Forma de pagamento (opcional)</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value ?? NENHUMA_FORMA_PAGAMENTO}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma forma de pagamento" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={NENHUMA_FORMA_PAGAMENTO}>Nenhuma</SelectItem>
                  {formasPagamento?.formasPagamento.map((forma) => (
                    <SelectItem key={forma.id} value={forma.id}>
                      {forma.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="diaVencimento"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Dia de vencimento (opcional)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="1"
                  min="1"
                  max="31"
                  placeholder="Ex: 10"
                  value={field.value ?? ''}
                  onChange={(e) =>
                    field.onChange(e.target.value === '' ? undefined : e.target.valueAsNumber)
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="competenciaInicio"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Competência início</FormLabel>
              <FormControl>
                <Input placeholder="AAAA-MM (ex: 2026-01)" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="competenciaFim"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Competência fim (opcional)</FormLabel>
              <FormControl>
                <Input
                  placeholder="AAAA-MM (ex: 2029-12)"
                  value={field.value ?? ''}
                  onChange={field.onChange}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="dataBaseCobranca"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Data da primeira cobrança</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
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
