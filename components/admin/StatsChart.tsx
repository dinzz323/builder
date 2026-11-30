'use client';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export type MonthStat = { month: string; gross: number; net: number };

export function StatsChart({ data }: { data: MonthStat[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.12)" />
          <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
          <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => (v >= 1e6 ? `${v / 1e6}jt` : v >= 1e3 ? `${v / 1e3}rb` : String(v))} />
          <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,.15)', borderRadius: 12 }} formatter={(v: number) => 'Rp ' + v.toLocaleString('id-ID')} />
          <Legend />
          <Bar dataKey="gross" name="Pendapatan kotor" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
          <Bar dataKey="net" name="Pendapatan bersih" fill="#34d399" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
