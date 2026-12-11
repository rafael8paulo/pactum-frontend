'use client';

import { situacaoDoMes } from '@/lib/resumo/alocacao';

interface InicioSubtituloProps {
  competencia: string;
}

export function InicioSubtitulo({ competencia }: InicioSubtituloProps) {
  const mes = situacaoDoMes(competencia);
  const complemento =
    mes.quando === 'passado'
      ? 'mês encerrado'
      : mes.quando === 'futuro'
        ? 'mês ainda não começou'
        : mes.diasRestantes === 1
          ? 'último dia do mês'
          : `faltam ${mes.diasRestantes} dias`;

  return <p suppressHydrationWarning>Seu mês em um olhar · {complemento}</p>;
}
