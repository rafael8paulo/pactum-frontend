'use client';

import { useState } from 'react';
import { LogOut, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/providers/auth-provider';

/** Rodapé da Sidebar: identidade, tema e saída. */
export function SidebarUsuario() {
  const { theme, setTheme } = useTheme();
  const { usuario, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex items-center gap-2 border-t pt-4">
      {usuario && (
        <span
          aria-hidden
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-[13px] font-semibold uppercase"
        >
          {usuario.nome.charAt(0)}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate text-[13px] font-medium" title={usuario?.nome}>
        {usuario?.nome}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        aria-label="Alternar tema"
      >
        <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      </Button>
      {usuario && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={handleLogout}
          disabled={isLoggingOut}
          aria-label="Sair"
        >
          {isLoggingOut ? <Spinner size="sm" /> : <LogOut className="h-4 w-4" />}
        </Button>
      )}
    </div>
  );
}
