import { Card, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDate, formatRupiah } from '@/lib/utils';

export type MutasiRow = { id: string; created_at: string; amount: number | string; status: string };

export function MutasiTable({ title, rows, empty }: { title: string; rows: MutasiRow[]; empty: string }) {
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-400">{empty}</p>
      ) : (
        <ul className="divide-y divide-white/10">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div>
                <p className="font-semibold tabular-nums">{formatRupiah(r.amount)}</p>
                <p className="text-xs text-slate-400">{formatDate(r.created_at)}</p>
              </div>
              <StatusBadge status={r.status} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
