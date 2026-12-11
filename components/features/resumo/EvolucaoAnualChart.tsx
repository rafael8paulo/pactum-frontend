'use client';

import { ComposedChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useHistoricoAnual } from '@/hooks/useResumo';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/utils';

const MES_LABELS: Record<string, string> = {
  '01': 'Jan', '02': 'Fev', '03': 'Mar', '04': 'Abr',
  '05': 'Mai', '06': 'Jun', '07': 'Jul', '08': 'Ago',
  '09': 'Set', '10': 'Out', '11': 'Nov', '12': 'Dez',
};

const SERIES = [
  { chave: 'receitas', nome: 'Receitas', cor: 'hsl(var(--pos))' },
  { chave: 'despesas', nome: 'Despesas', cor: 'hsl(var(--neg))' },
] as const;

interface ChartEntry {
  competencia: string;
  mes: string;
  receitas: number;
  despesas: number;
  saldo: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: { payload: ChartEntry }[];
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  const entry = payload?.[0]?.payload;
  if (!active || !entry) return null;
  return (
    <div className="space-y-1 rounded-lg border bg-background p-3 text-sm shadow-md">
      <p className="mb-2 font-semibold">{entry.mes}</p>
      <p className="text-pos">Receitas: {formatCurrency(entry.receitas)}</p>
      <p className="text-neg">Despesas: {formatCurrency(entry.despesas)}</p>
      <p className="font-semibold">Saldo: {formatCurrency(entry.saldo)}</p>
    </div>
  );
}

function formatYAxis(value: number): string {
  if (Math.abs(value) >= 1000) return `${(value / 1000).toLocaleString('pt-BR')}k`;
  return String(value);
}

interface EvolucaoAnualChartProps {
  /** Mês em destaque; os demais ficam esmaecidos. */
  competencia: string;
}

/** Preenche o contêiner: quem usa define a altura. */
export function EvolucaoAnualChart({ competencia }: EvolucaoAnualChartProps) {
  const ano = Number(competencia.split('-')[0]);
  const { data, isLoading } = useHistoricoAnual(ano);

  if (isLoading) return <Skeleton className="h-full w-full" />;

  if (!data?.meses.length) {
    return (
      <p className="py-8 text-center text-muted-foreground">
        Sem dados de evolução para {ano}.
      </p>
    );
  }

  const chartData: ChartEntry[] = data.meses.map((m) => ({
    competencia: m.competencia,
    mes: MES_LABELS[m.competencia.split('-')[1]] ?? m.competencia,
    receitas: m.totalReceitas,
    despesas: m.totalDespesas,
    saldo: m.saldo,
  }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={chartData} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} barGap={3}>
        <XAxis
          dataKey="mes"
          tickLine={false}
          axisLine={{ stroke: 'hsl(var(--border))' }}
          tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
        />
        <YAxis
          tickFormatter={formatYAxis}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
          width={44}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--muted))' }} />
        {SERIES.map((serie) => (
          <Bar
            key={serie.chave}
            dataKey={serie.chave}
            name={serie.nome}
            fill={serie.cor}
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
          >
            {chartData.map((entry) => (
              <Cell
                key={entry.competencia}
                fillOpacity={entry.competencia === competencia ? 1 : 0.45}
              />
            ))}
          </Bar>
        ))}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
