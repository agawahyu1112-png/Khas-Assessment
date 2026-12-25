'use client';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import type { DimensionSummary } from '@/lib/khas-scoring';

export function DimensionCharts({ dimensions }: { dimensions: DimensionSummary[] }) {
  const data = dimensions.map((d) => ({
    code: d.code,
    name: d.name,
    nilai: d.scorePercent ?? 0,
    target: 90,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">
          Perbandingan Nilai 8 Dimensi (%)
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="code" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="nilai" fill="#0D9488" radius={[6, 6, 0, 0]} name="Nilai (%)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">
          Radar Keseimbangan 8 Dimensi KHAS
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data}>
              <PolarGrid stroke="#CBD5E1" />
              <PolarAngleAxis dataKey="code" />
              <PolarRadiusAxis domain={[0, 100]} />
              <Radar
                name="Nilai (%)"
                dataKey="nilai"
                stroke="#0D9488"
                fill="#14B8A6"
                fillOpacity={0.35}
              />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
