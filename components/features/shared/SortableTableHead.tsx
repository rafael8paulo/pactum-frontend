'use client';

import { TableHead } from '@/components/ui/table';
import type { SortConfig } from '@/hooks/useSortableData';
import { SortButton } from './SortButton';

interface SortableTableHeadProps<T> {
  label: string;
  sortKey: keyof T;
  sortConfig: SortConfig<T> | null;
  onSort: (key: keyof T) => void;
  className?: string;
}

export function SortableTableHead<T>({ className, ...botao }: SortableTableHeadProps<T>) {
  return (
    <TableHead className={className}>
      <SortButton<T> {...botao} />
    </TableHead>
  );
}
