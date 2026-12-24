'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/providers/auth-provider';
import { PageLoader } from '@/components/ui/page-loader';
import { getLoginPath } from '@/lib/redirect';

const semMudancas = () => () => {};

/**
 * Enquanto a sessão é verificada, o conteúdo fica montado e oculto: as buscas da página já
 * começam, mas nenhum dado guardado no aparelho aparece antes da confirmação.
 *
 * O conteúdo só monta depois da hidratação: as páginas dependem de data, idioma e largura de
 * tela do navegador, e o HTML do servidor não coincidiria.
 */
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { usuario, isLoading } = useAuth();
  const router = useRouter();
  const teveSessao = useRef(false);
  const hidratado = useSyncExternalStore(semMudancas, () => true, () => false);

  useEffect(() => {
    if (usuario !== null) {
      teveSessao.current = true;
    } else if (!isLoading) {
      // Depois de sair, o próximo login não volta à página de quem saiu.
      router.replace(teveSessao.current ? '/login' : getLoginPath() ?? '/login');
    }
  }, [isLoading, usuario, router]);

  if (!isLoading && usuario === null) return null;
  return (
    <>
      {isLoading && <PageLoader />}
      {hidratado && <div className={isLoading ? 'hidden' : 'contents'}>{children}</div>}
    </>
  );
}
