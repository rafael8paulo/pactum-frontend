/**
 * Regras de tela do vencimento da despesa. O padrão (5º dia útil ou dia da conta) e o
 * `vencida` vêm sempre da API — aqui não há cálculo de calendário.
 * Sem imports em tempo de execução, para rodar direto no `node --test`.
 */

interface ComStatus {
  status?: 'PAGA' | 'PENDENTE' | 'AGENDADA';
  vencida?: boolean;
}

interface Ordenavel {
  descricao: string;
  dataVencimento?: string;
}

/** Dados do vencimento da despesa em edição; podem faltar no cache persistido. */
export interface VencimentoAtual {
  competencia: string;
  dataVencimento?: string;
  vencimentoAutomatico?: boolean;
}

interface EstadoCampo {
  /** `null`/`undefined` = campo intocado; string (inclusive vazia) = alterado pelo usuário. */
  valorCampo: string | null | undefined;
  competencia: string;
  /** Ausente na criação. */
  atual?: VencimentoAtual;
}

/** `yyyy-MM-dd` → `dd/MM/yyyy`, sem passar por `Date` (o fuso do aparelho não interfere). */
export function formatarVencimento(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

/** `yyyy-MM-dd` → `dd/MM`. */
export function formatarVencimentoCurto(iso: string): string {
  return formatarVencimento(iso).slice(0, 5);
}

/** A atualização otimista de status mantém o `vencida` anterior, por isso o status também conta. */
export function estaVencida(despesa: ComStatus): boolean {
  return despesa.status === 'PENDENTE' && despesa.vencida === true;
}

/** Vencimento mais antigo primeiro, desempate pela descrição; sem data vai para o fim. */
export function compararVencimento(a: Ordenavel, b: Ordenavel): number {
  const dataA = a.dataVencimento ?? '9999-99-99';
  const dataB = b.dataVencimento ?? '9999-99-99';
  return dataA.localeCompare(dataB) || a.descricao.localeCompare(b.descricao, 'pt-BR');
}

/** Card "A pagar": pendentes antes das agendadas, cada parte por vencimento. */
export function ordenarAPagar<T extends Ordenavel & ComStatus>(despesas: T[]): T[] {
  return despesas
    .filter((d) => d.status !== 'PAGA')
    .sort(
      (a, b) =>
        Number(a.status === 'AGENDADA') - Number(b.status === 'AGENDADA') ||
        compararVencimento(a, b)
    );
}

const intocado = (valorCampo: string | null | undefined) =>
  valorCampo === null || valorCampo === undefined;

/** O padrão só é exibido na criação ou quando uma data automática muda de competência. */
export function usaPadrao({ valorCampo, competencia, atual }: EstadoCampo): boolean {
  if (!intocado(valorCampo)) return false;
  if (!atual) return true;
  return competencia !== atual.competencia && atual.vencimentoAutomatico === true;
}

/** O que o campo "Vencimento" mostra. `padrao` é o da competência escolhida, se já chegou. */
export function vencimentoExibido(estado: EstadoCampo & { padrao?: string }): string {
  if (!intocado(estado.valorCampo)) return estado.valorCampo as string;
  if (usaPadrao(estado)) return estado.padrao ?? '';
  return estado.atual?.dataVencimento ?? '';
}

/** Corpo do POST/PUT: `dataVencimento` só vai quando o usuário alterou o campo, nunca `""`. */
export function montarDespesaRequest<T extends { dataVencimento?: string | null }>(
  valores: T
): Omit<T, 'dataVencimento'> & { dataVencimento?: string } {
  const { dataVencimento, ...resto } = valores;
  return dataVencimento ? { ...resto, dataVencimento } : resto;
}
