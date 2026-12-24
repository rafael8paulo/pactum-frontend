import { useQuery } from '@tanstack/react-query';
import { onboardingApi } from '@/lib/api/onboarding';
import type { OnboardingStatusResponse } from '@/types/onboarding';

/** Invalidar ao cadastrar ou remover forma de pagamento, receita ou conta recorrente. */
export const ONBOARDING_KEY = ['onboarding'];

export interface OnboardingStep {
  id: 'forma-pagamento' | 'renda' | 'contas-fixas';
  label: string;
  done: boolean;
}

export interface OnboardingStatus {
  /** Falso enquanto carrega ou se a consulta falhar. */
  disponivel: boolean;
  steps: OnboardingStep[];
  completed: number;
  total: number;
  isComplete: boolean;
}

/**
 * Progresso do roteiro inicial derivado apenas dos dados do servidor —
 * nada é guardado no dispositivo, então é igual em qualquer aparelho.
 */
export function useOnboardingStatus(): OnboardingStatus {
  const { data } = useQuery<OnboardingStatusResponse>({
    queryKey: ONBOARDING_KEY,
    queryFn: onboardingApi.status,
    // Concluído, só muda por uma remoção, que invalida a consulta.
    staleTime: ({ state }) =>
      state.data && Object.values(state.data).every(Boolean) ? Infinity : 60 * 1000,
  });

  const steps: OnboardingStep[] = [
    {
      id: 'forma-pagamento',
      label: 'Cadastrar forma de pagamento',
      done: data?.formaPagamento ?? false,
    },
    { id: 'renda', label: 'Informar sua renda mensal', done: data?.renda ?? false },
    { id: 'contas-fixas', label: 'Cadastrar contas fixas', done: data?.contasFixas ?? false },
  ];
  const completed = steps.filter((s) => s.done).length;

  return {
    disponivel: data !== undefined,
    steps,
    completed,
    total: steps.length,
    isComplete: completed === steps.length,
  };
}
