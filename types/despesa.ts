export type StatusDespesa = 'PAGA' | 'PENDENTE' | 'AGENDADA';

export type CategoriaDespesa =
  | 'FINANCIAMENTO'
  | 'CARTAO_CREDITO'
  | 'EDUCACAO'
  | 'SERVICOS'
  | 'LAZER'
  | 'IMPOSTO'
  | 'OUTROS';

export interface Despesa {
  id: string;
  descricao: string;
  valor: number;
  status: StatusDespesa;
  competencia: string;
  categoria: CategoriaDespesa;
  contaRecorrenteId?: string | null;
  /** ISO yyyy-MM-dd. Ainda não fornecido pela API — habilita agrupamento por dia quando existir. */
  data?: string | null;
  /** ISO yyyy-MM-dd. A API sempre envia; pode faltar só no cache persistido. */
  dataVencimento?: string;
  vencida?: boolean;
  vencimentoAutomatico?: boolean;
}

export interface CadastrarDespesaRequest {
  descricao: string;
  valor: number;
  status: StatusDespesa;
  competencia: string;
  categoria: CategoriaDespesa;
  /** Só quando o usuário escolhe a data; omitido, a API aplica a regra dela. */
  dataVencimento?: string;
}

export interface VencimentoPadraoResponse {
  competencia: string;
  dataVencimento: string;
}

export interface ListaDespesasResponse {
  despesas: Despesa[];
  total: number;
}

export interface DespesaFilters {
  status?: StatusDespesa;
  categoria?: CategoriaDespesa;
}
