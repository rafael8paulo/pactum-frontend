export interface VinculoTelegram {
  disponivel: boolean;
  conectado: boolean;
  conectadoEm: string | null;
}

export interface LinkTelegram {
  url: string;
  expiraEm: string;
}
