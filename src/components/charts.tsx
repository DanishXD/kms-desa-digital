"use client";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const COLORS = ["#0d1410", "#d96a3a", "#555a4e", "#ada48e", "#7d7663", "#232c25"];

export function Charts({ byCategory, byStatus, claims }: {
  byCategory: { name: string; count: number }[];
  byStatus: { name: string; count: number }[];
  claims: { name: string; count: number }[];
}) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="border-t border-brand-300 bg-white p-5">
        <p className="font-display text-lg tracking-tight text-brand-900">Inovasi per kategori</p>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={byCategory} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9e4d8" />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#7d7663" }} />
            <YAxis type="category" dataKey="name" width={118} tick={{ fontSize: 10, fill: "#555a4e" }} />
            <Tooltip />
            <Bar dataKey="count" fill="#172019" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="border-t border-brand-300 bg-white p-5">
        <p className="font-display text-lg tracking-tight text-brand-900">Status inovasi dan adopsi</p>
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie data={byStatus} dataKey="count" nameKey="name" outerRadius={80} label={{ fontSize: 10, fill: "#555a4e" }} isAnimationActive={false}>
              {byStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </PieChart>
        </ResponsiveContainer>
        <ul className="mt-2 space-y-1 text-sm">
          {claims.map((c) => (
            <li key={c.name} className="flex justify-between border-b border-brand-100 py-1 text-brand-600">
              <span>Klaim {c.name}</span><b className="num text-brand-900">{c.count}</b>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
