import { api } from './client';
import type { LinkTelegram, VinculoTelegram } from '@/types/telegram';

export const telegramApi = {
  situacao: () => api.get<VinculoTelegram>('/api/v1/telegram/vinculo').then((r) => r.data),

  gerarLink: () => api.post<LinkTelegram>('/api/v1/telegram/codigos').then((r) => r.data),

  desconectar: () => api.delete('/api/v1/telegram/vinculo').then(() => undefined),
};
