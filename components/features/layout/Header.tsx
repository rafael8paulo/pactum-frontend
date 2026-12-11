'use client';

import { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { MonthPicker } from './MonthPicker';

/** Rotas que já trazem o seletor de mês no próprio cabeçalho (`PageHeader`). */
const ROTAS_COM_CABECALHO_PROPRIO = ['/inicio', '/lancamentos'];

export function Header() {
  const pathname = usePathname();

  if (ROTAS_COM_CABECALHO_PROPRIO.some((rota) => pathname.startsWith(rota))) return null;

  return (
    <header className="flex h-16 items-center justify-end border-b bg-card px-6">
      <Suspense>
        <MonthPicker />
      </Suspense>
    </header>
  );
}
