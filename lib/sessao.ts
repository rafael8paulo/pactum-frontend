/** Verifica a sessão atual. Só um 401 apaga o cache: sem rede, ele é preservado. */
export async function verificarSessao<T>(
  consultar: () => Promise<T>,
  limparCache: () => void
): Promise<T | null> {
  try {
    return await consultar();
  } catch (error) {
    if ((error as { response?: { status?: number } })?.response?.status === 401) limparCache();
    return null;
  }
}

/** Encerra a sessão limpando o aparelho mesmo que o servidor não responda. */
export async function encerrarSessao(
  sair: () => Promise<unknown>,
  limparCache: () => void,
  avisarFalha: () => void
): Promise<void> {
  try {
    await sair();
  } catch {
    avisarFalha();
  } finally {
    limparCache();
  }
}
