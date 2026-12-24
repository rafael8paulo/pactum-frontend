// Origem fictícia: só serve para resolver o caminho como o navegador faria.
const BASE_INTERNA = 'http://interno.invalid';

/** Aceita só caminhos internos — evita open redirect via `?redirect=`. */
export function safeInternalPath(path: string | null | undefined): string | null {
  if (!path || !path.startsWith('/')) return null;

  let url: URL;
  try {
    url = new URL(path, BASE_INTERNA);
  } catch {
    return null;
  }

  // `/\\host` muda a origem; `/.//host` mantém a origem, mas vira `//host` no caminho.
  const saiDaAplicacao = url.origin !== BASE_INTERNA || url.pathname.startsWith('//');
  if (saiDaAplicacao || url.pathname.startsWith('/login')) return null;

  return url.pathname + url.search + url.hash;
}

/** Login que volta à página atual depois; `null` se já estiver nele. Só no browser. */
export function getLoginPath(): string | null {
  const { pathname, search } = window.location;
  if (pathname.startsWith('/login')) return null;
  return `/login?redirect=${encodeURIComponent(pathname + search)}`;
}

/** Destino pós-login: rota pretendida (`?redirect=`) ou `/inicio`. Só no browser. */
export function getPostLoginPath(): string {
  if (typeof window === 'undefined') return '/inicio';
  const redirect = new URLSearchParams(window.location.search).get('redirect');
  return safeInternalPath(redirect) ?? '/inicio';
}
