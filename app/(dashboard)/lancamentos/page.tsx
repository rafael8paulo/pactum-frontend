import { Suspense } from 'react';
import { DespesaTable } from '@/components/features/despesas/DespesaTable';
import { ReceitaTable } from '@/components/features/receitas/ReceitaTable';
import { LancamentosSubtitulo } from '@/components/features/lancamentos/LancamentosSubtitulo';
import { SegmentedTipo } from '@/components/features/lancamentos/SegmentedTipo';
import { PageHeader } from '@/components/features/layout/PageHeader';
import { getCurrentCompetencia } from '@/lib/utils';
import type {
  DespesaFilters as FiltersType,
  StatusDespesa,
  CategoriaDespesa,
} from '@/types/despesa';

interface LancamentosPageProps {
  searchParams: Promise<{
    tipo?: string;
    competencia?: string;
    status?: string;
    categoria?: string;
  }>;
}

export default async function LancamentosPage({
  searchParams,
}: LancamentosPageProps) {
  const params = await searchParams;
  const competencia = params.competencia ?? getCurrentCompetencia();
  const tipo = params.tipo === 'receita' ? 'receita' : 'despesa';

  const filters: FiltersType = {};
  if (params.status) filters.status = params.status as StatusDespesa;
  if (params.categoria) filters.categoria = params.categoria as CategoriaDespesa;

  return (
    <div className="md:min-h-full md:bg-muted/40">
      <div className="mx-auto w-full max-w-screen-2xl space-y-4 py-4 md:p-6 lg:px-8">
        {/* Mobile: título e tipo; no desktop o tipo mora na barra da própria listagem */}
        <h1 className="px-4 text-2xl font-semibold md:hidden">Lançamentos</h1>
        <PageHeader
          titulo="Lançamentos"
          subtitulo={<LancamentosSubtitulo competencia={competencia} />}
        />
        <div className="px-4 md:hidden">
          <Suspense>
            <SegmentedTipo tipo={tipo} />
          </Suspense>
        </div>
        {tipo === 'despesa' ? (
          <DespesaTable
            competencia={competencia}
            filters={Object.keys(filters).length > 0 ? filters : undefined}
          />
        ) : (
          <Suspense>
            <ReceitaTable competencia={competencia} />
          </Suspense>
        )}
      </div>
    </div>
  );
}
