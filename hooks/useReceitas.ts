import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { receitaApi } from '@/lib/api/receitas';
import { getErrorMessage } from '@/lib/api/error';
import { ONBOARDING_KEY } from '@/hooks/useOnboardingStatus';
import type { CadastrarReceitaRequest, ListaReceitasResponse } from '@/types/receita';

export function useReceitas(competencia: string) {
  return useQuery<ListaReceitasResponse>({
    queryKey: ['receitas', competencia],
    queryFn: () => receitaApi.listar(competencia),
  });
}

export function useCadastrarReceita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CadastrarReceitaRequest) => receitaApi.cadastrar(data),
    onSuccess: (criada) => {
      queryClient.invalidateQueries({ queryKey: ['receitas'] });
      queryClient.invalidateQueries({ queryKey: ['resumo'] });
      queryClient.invalidateQueries({ queryKey: ['metas-economia'] });
      queryClient.invalidateQueries({ queryKey: ONBOARDING_KEY });
      toast.success('Receita cadastrada com sucesso.', {
        duration: 6000,
        action: {
          label: 'Desfazer',
          onClick: () => {
            receitaApi
              .remover(criada.id)
              .then(() => toast.success('Cadastro desfeito.'))
              .catch((error) => toast.error(getErrorMessage(error)))
              .finally(() => {
                queryClient.invalidateQueries({ queryKey: ['receitas'] });
                queryClient.invalidateQueries({ queryKey: ['resumo'] });
                queryClient.invalidateQueries({ queryKey: ['metas-economia'] });
                queryClient.invalidateQueries({ queryKey: ONBOARDING_KEY });
              });
          },
        },
      });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useAtualizarReceita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CadastrarReceitaRequest }) =>
      receitaApi.atualizar(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receitas'] });
      queryClient.invalidateQueries({ queryKey: ['resumo'] });
      queryClient.invalidateQueries({ queryKey: ['metas-economia'] });
      toast.success('Receita atualizada com sucesso.');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useRemoverReceita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => receitaApi.remover(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receitas'] });
      queryClient.invalidateQueries({ queryKey: ['resumo'] });
      queryClient.invalidateQueries({ queryKey: ['metas-economia'] });
      queryClient.invalidateQueries({ queryKey: ONBOARDING_KEY });
      toast.success('Receita removida.');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}
