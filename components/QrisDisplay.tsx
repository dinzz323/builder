import { formatRupiah } from '@/lib/utils';

export function QrisDisplay({ src, amount, caption }: { src: string; amount?: number; caption?: string }) {
  return (
    <div className="mx-auto w-full max-w-xs text-center">
      <div className="rounded-2xl bg-white p-3 shadow-[0_0_40px_rgba(96,165,250,.4)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="Kode QRIS" className="mx-auto aspect-square w-full object-contain" />
      </div>
      {amount ? <p className="mt-3 text-xl font-bold">{formatRupiah(amount)}</p> : null}
      {caption ? <p className="mt-1 text-sm text-slate-300">{caption}</p> : null}
    </div>
  );
}
