export type Operator = 'Telkomsel' | 'Indosat' | 'XL' | 'Axis' | 'Tri' | 'Smartfren';

const PREFIX: Record<Operator, string[]> = {
  Telkomsel: ['0811', '0812', '0813', '0821', '0822', '0823', '0851', '0852', '0853'],
  Indosat: ['0814', '0815', '0816', '0855', '0856', '0857', '0858'],
  XL: ['0817', '0818', '0819', '0859', '0877', '0878'],
  Axis: ['0831', '0832', '0833', '0838'],
  Tri: ['0895', '0896', '0897', '0898', '0899'],
  Smartfren: ['0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889'],
};

export function normalizePhone(input: string): string {
  let n = input.replace(/[^\d+]/g, '');
  if (n.startsWith('+62')) n = '0' + n.slice(3);
  else if (n.startsWith('62')) n = '0' + n.slice(2);
  return n;
}

export function detectOperator(input: string): Operator | null {
  const n = normalizePhone(input);
  if (n.length < 4) return null;
  const p = n.slice(0, 4);
  for (const [op, list] of Object.entries(PREFIX)) if (list.includes(p)) return op as Operator;
  return null;
}
