'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Landmark, Receipt, Repeat, Send, Target, Wallet } from 'lucide-react';
import { NovoLancamentoDialog } from '@/components/features/lancamentos/NovoLancamentoDialog';
import { cn } from '@/lib/utils';
import { SidebarUsuario } from './SidebarUsuario';

const navItems = [
  { href: '/inicio', label: 'Início', icon: Home },
  { href: '/lancamentos', label: 'Lançamentos', icon: Receipt },
  { href: '/recorrentes', label: 'Recorrentes', icon: Repeat },
  { href: '/mais/patrimonio', label: 'Patrimônio', icon: Wallet },
  { href: '/mais/metas-economia', label: 'Metas de economia', icon: Target },
  { href: '/mais/formas-pagamento', label: 'Formas de pagamento', icon: Landmark },
  { href: '/mais/telegram', label: 'Telegram', icon: Send },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-60 flex-col gap-6 border-r bg-card px-4 py-6">
      <div className="flex items-center gap-2.5 px-2">
        <span
          aria-hidden
          className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-brand font-numeric text-lg font-extrabold text-brand-foreground"
        >
          P
        </span>
        <span className="font-numeric text-xl font-bold tracking-tight">Pactum</span>
      </div>

      <NovoLancamentoDialog />

      <nav className="flex-1 space-y-1 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex min-h-10 items-center gap-2.5 whitespace-nowrap rounded-[10px] px-2.5 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isActive
                  ? 'bg-brand-tint font-semibold text-brand'
                  : 'font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <SidebarUsuario />
    </aside>
  );
}
