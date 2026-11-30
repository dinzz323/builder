import type { Operator } from '@/lib/operator-detect';

const COLORS: Record<Operator, string> = {
  Telkomsel: 'bg-red-500/20 text-red-300',
  Indosat: 'bg-yellow-500/20 text-yellow-300',
  XL: 'bg-sky-500/20 text-sky-300',
  Axis: 'bg-purple-500/20 text-purple-300',
  Tri: 'bg-fuchsia-500/20 text-fuchsia-300',
  Smartfren: 'bg-orange-500/20 text-orange-300',
};
export function OperatorBadge({ operator }: { operator: Operator | null }) {
  if (!operator) return <span className="text-xs text-slate-400">Operator belum terdeteksi</span>;
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${COLORS[operator]}`}>{operator}</span>;
}
