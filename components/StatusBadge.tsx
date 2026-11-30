const COLORS: Record<string, string> = {
  pending: 'bg-amber-500/20 text-amber-300',
  diproses: 'bg-sky-500/20 text-sky-300',
  success: 'bg-emerald-500/20 text-emerald-300',
  approved: 'bg-emerald-500/20 text-emerald-300',
  selesai: 'bg-emerald-500/20 text-emerald-300',
  expired: 'bg-slate-500/20 text-slate-300',
  failed: 'bg-rose-500/20 text-rose-300',
  rejected: 'bg-rose-500/20 text-rose-300',
  ditolak: 'bg-rose-500/20 text-rose-300',
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${COLORS[status] ?? 'bg-white/10'}`}>{status}</span>;
}
