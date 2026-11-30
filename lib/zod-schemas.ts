import { z } from 'zod';

export const CATEGORIES = ['ewallet', 'pulsa', 'data', 'token_listrik', 'game'] as const;
export const FIXED_FEES: Record<string, number> = { pulsa: 3000, token_listrik: 2000, data: 500 };

const clean = (s: string) => s.replace(/[<>]/g, '').trim();

export const topupAutoSchema = z.object({ amount: z.coerce.number().int().min(1000).max(2_000_000) });
export const topupManualSchema = z.object({
  amount: z.coerce.number().int().min(1000).max(10_000_000),
  proofPath: z.string().min(5).max(200),
});
export const statusQuerySchema = z.object({ transactionId: z.string().min(3).max(120) });

export const purchaseSchema = z.object({
  productId: z.string().uuid(),
  targetNumber: z.string().transform(clean).pipe(z.string().min(3).max(32).regex(/^[0-9A-Za-z+\-]+$/, 'Format nomor tidak valid')),
  targetName: z.string().transform(clean).pipe(z.string().max(80)).optional(),
  zoneId: z.string().transform(clean).pipe(z.string().max(12).regex(/^[0-9]*$/)).optional(),
});

export const productQuerySchema = z.object({
  category: z.enum(CATEGORIES),
  provider: z.string().max(40).optional(),
});

export const productSchema = z
  .object({
    category: z.enum(CATEGORIES),
    provider: z.string().transform(clean).pipe(z.string().min(2).max(40)),
    name: z.string().transform(clean).pipe(z.string().min(2).max(80)),
    nominal: z.coerce.number().int().min(1),
    price: z.coerce.number().int().min(0),
    admin_fee: z.coerce.number().int().min(0).default(0),
    is_active: z.boolean().default(true),
  })
  .superRefine((v, ctx) => {
    if (v.category === 'ewallet' && (v.nominal < 1000 || v.nominal > 1_000_000))
      ctx.addIssue({ code: 'custom', path: ['nominal'], message: 'Nominal e-wallet harus 1.000 - 1.000.000' });
    if (v.category === 'pulsa' && v.nominal < 5000)
      ctx.addIssue({ code: 'custom', path: ['nominal'], message: 'Pulsa minimal 5.000' });
  });

export const adminLoginSchema = z.object({ email: z.string().email().max(120), password1: z.string().min(1).max(200) });
export const adminStep2Schema = z.object({ password2: z.string().min(1).max(200) });
export const credentialsSchema = z
  .object({
    currentPassword1: z.string().min(1).max(200),
    currentPassword2: z.string().min(1).max(200),
    email: z.string().email().max(120),
    password1: z.string().min(10).max(200),
    password2: z.string().min(10).max(200),
  })
  .refine((v) => v.password1 !== v.password2, { message: 'Password 1 dan 2 harus berbeda', path: ['password2'] });

export const registerSchema = z.object({
  username: z.string().trim().min(3).max(30),
  email: z.string().email(),
  phone: z.string().regex(/^[0-9+]{8,15}$/, 'Nomor HP tidak valid'),
  password: z.string().min(8).max(100),
});
