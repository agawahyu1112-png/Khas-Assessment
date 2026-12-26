'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import type { DimensionSummary } from '@/lib/khas-scoring';

interface TooltipPayloadItem {
  value?: number;
  payload?: { code: string; name: string; nilai: number };
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg text-xs">
      <p className="font-bold text-slate-900">
        {item.code}. {item.name}
      </p>
      <p className="mt-1 text-teal-700 font-semibold">
        Nilai: <span className="text-slate-900 font-extrabold">{item.nilai.toFixed(1)}%</span>
      </p>
    </div>
  );
}

export function DimensionCharts({ dimensions }: { dimensions: DimensionSummary[] }) {
  const data = dimensions.map((d) => ({
    code: d.code,
    name: d.name,
    nilai: d.scorePercent ?? 0,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Perbandingan Nilai 8 Dimensi (%)</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Garis putus-putus menandai target kategori Sangat Baik (90%)
            </p>
          </div>
          <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
            Target 90%
          </span>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="khasTealBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0D9488" stopOpacity={1} />
                  <stop offset="100%" stopColor="#14B8A6" stopOpacity={0.75} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="code"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fontWeight: 600, fill: '#475569' }}
              />
              <YAxis
                domain={[0, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#64748B' }}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(13,148,136,0.06)' }} />
              <ReferenceLine y={90} stroke="#059669" strokeDasharray="4 4" strokeWidth={1.5} />
              <Bar dataKey="nilai" fill="url(#khasTealBar)" radius={[8, 8, 0, 0]} maxBarSize={42} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">Radar Keseimbangan 8 Dimensi KHAS</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Memetakan area terkuat dan dimensi yang perlu pembinaan segera
          </p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data}>
              <PolarGrid stroke="#CBD5E1" />
              <PolarAngleAxis
                dataKey="code"
                tick={{ fontSize: 12, fontWeight: 700, fill: '#334155' }}
              />
              <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748B' }} />
              <Radar
                name="Nilai (%)"
                dataKey="nilai"
                stroke="#0D9488"
                strokeWidth={2.5}
                fill="#14B8A6"
                fillOpacity={0.28}
              />
              <Tooltip content={<CustomTooltip />} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
