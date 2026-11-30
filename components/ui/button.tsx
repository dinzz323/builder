import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const variants = {
  aurora: 'btn-aurora text-white hover:brightness-110',
  outline: 'border border-white/20 bg-white/5 text-slate-100 hover:bg-white/10',
  danger: 'bg-rose-600 text-white hover:bg-rose-500',
  ghost: 'text-slate-200 hover:bg-white/10',
};
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants };

export const Button = forwardRef<HTMLButtonElement, Props>(({ className, variant = 'aurora', ...p }, ref) => (
  <button
    ref={ref}
    className={cn('inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50', variants[variant], className)}
    {...p}
  />
));
Button.displayName = 'Button';
