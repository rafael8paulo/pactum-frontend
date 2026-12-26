export const PRAZOS = [7, 15, 30] as const;

export type Prazo = (typeof PRAZOS)[number];

export const PRAZO_PADRAO: Prazo = 7;

export interface ConsultaDoPrazo {
  /** `quantidade` informada pela API; `undefined` enquanto não há dados deste prazo. */
  quantidade: number | undefined;
  isError: boolean;
  errorUpdateCount: number;
  fetchStatus: 'fetching' | 'paused' | 'idle';
}

export type EstadoDoQuadro = 'carregando' | 'erro' | 'vazio' | 'lista';

/**
 * A ordem importa: dados do prazo valem mais que a falha. Sem dados, `errorUpdateCount` mantém o
 * erro visível durante a nova tentativa, quando o TanStack Query volta a `pending` e limpa o erro.
 */
export function estadoDoQuadro({
  quantidade,
  isError,
  errorUpdateCount,
  fetchStatus,
}: ConsultaDoPrazo): EstadoDoQuadro {
  if (quantidade !== undefined) return quantidade === 0 ? 'vazio' : 'lista';
  if (isError || errorUpdateCount > 0 || fetchStatus === 'paused') return 'erro';
  return 'carregando';
}

export function textoQuantidade(quantidade: number): string {
  return quantidade === 1 ? '1 cobrança' : `${quantidade} cobranças`;
}

export function mensagemSemCobrancas(dias: Prazo): string {
  return `Nenhuma cobrança prevista nos próximos ${dias} dias.`;
}

/** `aaaa-mm-dd` para `dd/mm/aaaa`, sem passar por `Date` (que deslocaria o dia pelo fuso). */
export function formatarDataCobranca(data: string): string {
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function ehHoje(data: string, hoje: Date = new Date()): boolean {
  const [ano, mes, dia] = data.split('-').map(Number);
  return ano === hoje.getFullYear() && mes === hoje.getMonth() + 1 && dia === hoje.getDate();
}
