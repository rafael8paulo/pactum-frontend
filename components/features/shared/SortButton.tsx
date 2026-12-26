'use client';

import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SortConfig } from '@/hooks/useSortableData';

interface SortButtonProps<T> {
  label: string;
  sortKey: keyof T;
  sortConfig: SortConfig<T> | null;
  onSort: (key: keyof T) => void;
}

export function SortButton<T>({ label, sortKey, sortConfig, onSort }: SortButtonProps<T>) {
  const isActive = sortConfig?.key === sortKey;
  const Icon = isActive
    ? sortConfig?.direction === 'asc'
      ? ArrowUp
      : ArrowDown
    : ArrowUpDown;

  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className={cn(
        'inline-flex items-center gap-1 rounded-sm font-medium hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isActive ? 'text-foreground' : 'text-muted-foreground'
      )}
    >
      {label}
      <Icon className={cn('h-3.5 w-3.5', !isActive && 'opacity-50')} />
    </button>
  );
}
