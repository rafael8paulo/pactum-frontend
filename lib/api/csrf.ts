import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

const CSRF_URL = '/api/v1/auth/csrf';
const METODOS_QUE_ALTERAM = ['post', 'put', 'patch', 'delete'];

interface CsrfToken {
  headerName: string;
  token: string;
}

type ConfigComRetry = InternalAxiosRequestConfig & { csrfRepetida?: boolean };

/**
 * Envia o token CSRF nas requisições que alteram dados. Se o endpoint do token não
 * responder (API anterior à proteção), a requisição segue sem o cabeçalho.
 * Devolve a função que descarta o token guardado, para usar quando a sessão muda.
 */
export function instalarCsrf(api: AxiosInstance): () => void {
  let pendente: Promise<CsrfToken | null> | null = null;

  const descartar = () => {
    pendente = null;
  };

  function obter(): Promise<CsrfToken | null> {
    pendente ??= api
      .get<CsrfToken>(CSRF_URL)
      .then(({ data }) => (data?.token && data.headerName ? data : null))
      .catch(() => null)
      .then((token) => {
        if (!token) descartar(); // falha não fica guardada
        return token;
      });
    return pendente;
  }

  const altera = (config?: InternalAxiosRequestConfig) =>
    METODOS_QUE_ALTERAM.includes(config?.method?.toLowerCase() ?? '');

  api.interceptors.request.use(async (config) => {
    if (!altera(config)) return config;
    const csrf = await obter();
    if (csrf) config.headers.set(csrf.headerName, csrf.token);
    return config;
  });

  api.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as ConfigComRetry | undefined;
    if (error.response?.status !== 403 || !config || !altera(config) || config.csrfRepetida) {
      return Promise.reject(error);
    }
    descartar();
    if (!(await obter())) return Promise.reject(error);
    config.csrfRepetida = true;
    return api.request(config);
  });

  return descartar;
}
