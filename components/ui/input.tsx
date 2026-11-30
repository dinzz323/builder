import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input
    ref={ref}
    className={cn('w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:border-violet-400 focus:outline-none', className)}
    {...p}
  />
));
Input.displayName = 'Input';

export function Label({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-sm text-slate-300">{children}</label>;
}
