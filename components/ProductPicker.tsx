import { cn, formatRupiah } from '@/lib/utils';

export type Product = { id: string; provider: string; name: string; nominal: number; price: number; admin_fee: number };

export function ProductPicker({ products, selectedId, onSelect }: { products: Product[]; selectedId: string | null; onSelect: (p: Product) => void }) {
  if (products.length === 0) return <p className="text-sm text-slate-400">Belum ada produk tersedia untuk pilihan ini.</p>;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {products.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onSelect(p)}
          className={cn('rounded-xl border p-3 text-left transition', selectedId === p.id ? 'border-violet-400 bg-violet-500/20 glow' : 'border-white/15 bg-white/5 hover:bg-white/10')}
        >
          <p className="text-sm font-semibold">{p.name}</p>
          <p className="mt-1 text-sm text-slate-300 tabular-nums">{formatRupiah(p.price)}</p>
          {p.admin_fee > 0 && <p className="text-xs text-slate-400">+ fee {formatRupiah(p.admin_fee)}</p>}
        </button>
      ))}
    </div>
  );
}
