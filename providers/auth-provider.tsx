'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { authApi } from '@/lib/api/auth';
import { descartarCsrf } from '@/lib/api/client';
import { encerrarSessao, verificarSessao } from '@/lib/sessao';
import { clearFinancialCache } from '@/lib/query-client';
import { getPostLoginPath } from '@/lib/redirect';
import type { Usuario, LoginRequest, CadastroRequest } from '@/types/auth';

interface AuthContextType {
  usuario: Usuario | null;
  isLoading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  cadastro: (data: CadastroRequest) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    verificarSessao(authApi.me, clearFinancialCache)
      .then(setUsuario)
      .finally(() => setIsLoading(false));
  }, []);

  async function login(data: LoginRequest) {
    const u = await authApi.login(data);
    descartarCsrf(); // o token muda com a sessão
    clearFinancialCache(); // nunca herda cache de outra sessão
    setUsuario(u);
    router.push(getPostLoginPath());
  }

  async function cadastro(data: CadastroRequest) {
    const u = await authApi.cadastro(data);
    descartarCsrf();
    clearFinancialCache();
    setUsuario(u);
    router.push('/inicio');
  }

  async function logout() {
    // dados financeiros não podem sobreviver à sessão no dispositivo
    await encerrarSessao(authApi.logout, clearFinancialCache, () =>
      toast.error('Não foi possível encerrar a sessão no servidor. Ela pode continuar ativa.')
    );
    descartarCsrf();
    setUsuario(null);
    router.push('/login');
  }

  return (
    <AuthContext.Provider value={{ usuario, isLoading, login, cadastro, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
