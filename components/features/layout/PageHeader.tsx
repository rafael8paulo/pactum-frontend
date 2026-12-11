import { Suspense } from 'react';
import { MonthPicker } from './MonthPicker';

interface PageHeaderProps {
  titulo: string;
  subtitulo?: React.ReactNode;
}

/** Cabeçalho desktop de página: título à esquerda, seletor de mês à direita. */
export function PageHeader({ titulo, subtitulo }: PageHeaderProps) {
  return (
    <div className="hidden items-center justify-between gap-4 md:flex">
      <div className="min-w-0">
        <h1 className="font-numeric text-[26px] font-bold leading-tight">{titulo}</h1>
        {subtitulo && <div className="min-h-5 text-sm text-muted-foreground">{subtitulo}</div>}
      </div>
      <Suspense>
        <MonthPicker />
      </Suspense>
    </div>
  );
}
