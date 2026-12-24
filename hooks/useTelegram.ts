import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { telegramApi } from '@/lib/api/telegram';
import { getErrorMessage } from '@/lib/api/error';
import type { LinkTelegram, VinculoTelegram } from '@/types/telegram';

const CHAVE = ['telegram', 'vinculo'] as const;

export function useVinculoTelegram() {
  const query = useQuery<VinculoTelegram>({
    queryKey: CHAVE,
    queryFn: telegramApi.situacao,
    // a conexão acontece fora do site: sempre reconsultar na volta
    staleTime: 0,
    refetchOnWindowFocus: 'always',
  });

  // O TanStack só observa a visibilidade da aba; quem volta do app do Telegram
  // no computador apenas devolve o foco à janela.
  const { refetch } = query;
  useEffect(() => {
    const atualizar = () => void refetch({ cancelRefetch: false });
    window.addEventListener('focus', atualizar);
    return () => window.removeEventListener('focus', atualizar);
  }, [refetch]);

  return query;
}

export function useGerarLinkTelegram() {
  return useMutation<LinkTelegram, unknown, void>({
    mutationFn: () => telegramApi.gerarLink(),
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useDesconectarTelegram() {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, void>({
    mutationFn: () => telegramApi.desconectar(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CHAVE });
      toast.success('Telegram desconectado.');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}
