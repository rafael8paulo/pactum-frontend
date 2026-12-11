import { PageHeader } from '@/components/features/layout/PageHeader';
import { APagarCard } from '@/components/features/resumo/APagarCard';
import { EvolucaoResponsiva } from '@/components/features/resumo/EvolucaoResponsiva';
import { InicioSubtitulo } from '@/components/features/resumo/InicioSubtitulo';
import { PendentesAviso } from '@/components/features/resumo/PendentesAviso';
import { SaldoDesktop } from '@/components/features/resumo/SaldoDesktop';
import { SaldoHero } from '@/components/features/resumo/SaldoHero';
import { MetaCardErrorBoundary } from '@/components/features/metas-economia/MetaCardErrorBoundary';
import { MetaInicio } from '@/components/features/metas-economia/MetaInicio';
import { SetupChecklist } from '@/components/features/onboarding/SetupChecklist';
import { getCurrentCompetencia } from '@/lib/utils';

interface InicioPageProps {
  searchParams: Promise<{
    competencia?: string;
  }>;
}

export default async function InicioPage({ searchParams }: InicioPageProps) {
  const params = await searchParams;
  const competencia = params.competencia ?? getCurrentCompetencia();

  return (
    <div className="md:min-h-full md:bg-muted/40">
      <div className="mx-auto w-full max-w-screen-2xl space-y-4 p-4 md:space-y-5 md:p-6 lg:px-8">
        <PageHeader titulo="Início" subtitulo={<InicioSubtitulo competencia={competencia} />} />

        <SetupChecklist competencia={competencia} />

        {/* Mobile e desktop têm apresentações próprias do saldo */}
        <div className="md:hidden">
          <SaldoHero competencia={competencia} />
        </div>
        <div className="hidden md:block">
          <SaldoDesktop competencia={competencia} />
        </div>

        {/* Telas largas: evolução à esquerda; a pagar e meta numa coluna à direita */}
        <div className="flex flex-col gap-4 md:gap-5 xl:grid xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex flex-col gap-4 md:gap-5 lg:grid lg:grid-cols-2 lg:items-start xl:flex xl:items-stretch">
            <div className="hidden md:block">
              <APagarCard competencia={competencia} />
            </div>
            <MetaCardErrorBoundary>
              <MetaInicio competencia={competencia} />
            </MetaCardErrorBoundary>
            <div className="empty:hidden md:hidden">
              <PendentesAviso competencia={competencia} />
            </div>
          </div>

          <div className="min-w-0 xl:order-first">
            <EvolucaoResponsiva competencia={competencia} />
          </div>
        </div>
      </div>
    </div>
  );
}
