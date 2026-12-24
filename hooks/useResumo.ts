import { useQuery } from '@tanstack/react-query';
import { resumoApi } from '@/lib/api/resumo';
import type { ResumoMensal, HistoricoAnualResponse } from '@/types/resumo';

export function useResumoMensal(competencia: string) {
  return useQuery<ResumoMensal>({
    queryKey: ['resumo', 'mensal', competencia],
    queryFn: () => resumoApi.mensal(competencia),
  });
}

export function useHistoricoAnual(ano: number) {
  return useQuery<HistoricoAnualResponse>({
    queryKey: ['resumo', 'anual', ano],
    queryFn: () => resumoApi.anual(ano),
  });
}

export function useSerieMensal(de: string, ate: string) {
  return useQuery<ResumoMensal[]>({
    queryKey: ['resumo', 'serie', de, ate],
    queryFn: () => resumoApi.serie(de, ate),
  });
}
