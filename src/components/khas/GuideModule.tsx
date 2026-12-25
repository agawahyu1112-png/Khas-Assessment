'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';

export function GuideModule() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Modul 04 — Petunjuk Penggunaan Instrumen KHAS
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Panduan baku pengisian self-assessment Kantin Sehat, Aman, dan Halal (KHAS) agar hasil
          penilaian objektif, konsisten, dan dapat diaudit.
        </p>
      </div>

      <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <div className="text-xs text-red-900 leading-relaxed">
          <p className="font-bold text-sm mb-0.5">Peringatan Keamanan Pangan</p>
          Pencapaian kategori <strong>Sangat Baik (≥ 90%)</strong> tidak menghapus kewajiban
          pengelola kantin untuk segera menindaklanjuti temuan berisiko tinggi (khususnya{' '}
          <strong>Prioritas 1 - Kritis</strong> dan <strong>Prioritas 2 - Tinggi</strong>).
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs text-slate-700">
        <div className="rounded-xl border border-slate-200 p-4 space-y-2">
          <h3 className="text-sm font-bold text-slate-900">1. Cara Penilaian Baku (0 / 1 / 2)</h3>
          <p>
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold mr-1">
              2
            </span>
            <strong>Sudah ada lengkap:</strong> Seluruh kriteria terpenuhi penuh.
          </p>
          <p>
            <span className="px-2 py-0.5 rounded bg-yellow-100 text-yellow-800 font-semibold mr-1">
              1
            </span>
            <strong>Sudah ada, tapi tidak semua:</strong> Sebagian terpenuhi (wajib catatan/bukti).
          </p>
          <p>
            <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-semibold mr-1">
              0
            </span>
            <strong>Tidak ada:</strong> Belum tersedia atau tidak dilaksanakan (wajib catatan/bukti).
          </p>
          <p>
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold mr-1">
              —
            </span>
            <strong>Belum Dinilai:</strong> Tidak dihitung sebagai skor 0.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 space-y-1.5">
          <h3 className="text-sm font-bold text-slate-900">2. Rumus &amp; Contoh Perhitungan</h3>
          <p>• Poin Indikator = <code>Bobot Tetap × Skor Angka ÷ 2</code></p>
          <p>• Gap Poin = <code>Bobot Tetap − Poin Diperoleh</code></p>
          <p className="bg-slate-50 border border-slate-200 rounded-lg p-2">
            Contoh: Bobot 3 dan Skor 1 → <code>3 × 1 ÷ 2 = 1,5 poin</code> (Gap 1,5 → Prioritas 2 -
            Tinggi, SLA 14 Hari).
          </p>
          <p>• Nilai Dimensi (%) = <code>(Σ Poin Dimensi ÷ Σ Bobot Dimensi) × 100%</code></p>
          <p>• Nilai Akhir KHAS = <code>(A + B + C + D + E + F + G + H) ÷ 8</code></p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 text-xs font-bold text-slate-800">
          3. Ambang Kategori Hasil KHAS
        </div>
        <table className="w-full text-xs text-left">
          <thead className="border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-4 py-2.5">Kategori</th>
              <th className="px-4 py-2.5">Rentang Nilai</th>
              <th className="px-4 py-2.5">Tindakan Umum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr><td className="px-4 py-2 font-semibold text-emerald-700">Sangat Baik</td><td className="px-4 py-2">≥ 90%</td><td className="px-4 py-2">Pertahankan &amp; audit berkala</td></tr>
            <tr><td className="px-4 py-2 font-semibold text-teal-700">Baik</td><td className="px-4 py-2">75% – &lt; 90%</td><td className="px-4 py-2">Perbaiki temuan minor</td></tr>
            <tr><td className="px-4 py-2 font-semibold text-amber-700">Perlu Peningkatan</td><td className="px-4 py-2">60% – &lt; 75%</td><td className="px-4 py-2">Susun rencana perbaikan terstruktur</td></tr>
            <tr><td className="px-4 py-2 font-semibold text-red-700">Prioritas Pembinaan</td><td className="px-4 py-2">&lt; 60%</td><td className="px-4 py-2">Pendampingan intensif &amp; perbaikan segera</td></tr>
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
        <div className="rounded-xl bg-teal-50 border border-teal-100 p-3"><div className="font-bold text-teal-800 mb-1">1. Lengkapi Metadata</div><p className="text-slate-600">Asesor, tanggal, lokasi kantin, dan periode.</p></div>
        <div className="rounded-xl bg-teal-50 border border-teal-100 p-3"><div className="font-bold text-teal-800 mb-1">2. Nilai 44 Indikator</div><p className="text-slate-600">Pilih 0/1/2 &amp; isi bukti bila skor &lt; 2.</p></div>
        <div className="rounded-xl bg-teal-50 border border-teal-100 p-3"><div className="font-bold text-teal-800 mb-1">3. Finalisasi</div><p className="text-slate-600">44/44 terisi agar status FINAL &amp; terkunci.</p></div>
        <div className="rounded-xl bg-teal-50 border border-teal-100 p-3"><div className="font-bold text-teal-800 mb-1">4. Tindak Lanjut CAPA</div><p className="text-slate-600">PIC, rencana aktual, dan tenggat SLA.</p></div>
        <div className="rounded-xl bg-teal-50 border border-teal-100 p-3"><div className="font-bold text-teal-800 mb-1">5. Verifikasi &amp; PDF</div><p className="text-slate-600">Verifikator mengesahkan &amp; unduh laporan.</p></div>
      </div>
    </div>
  );
}
