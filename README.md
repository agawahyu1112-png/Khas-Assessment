# Sistem Self-Assessment Otomatis — Kantin Sehat, Aman, dan Halal (KHAS)

Tech Stack:
- **Next.js 15 (App Router)** + **TypeScript** + **Tailwind CSS**
- **shadcn/ui** & **Lucide React**
- **Recharts** (Bar Chart & Radar Chart per dimensi)
- **Supabase** (PostgreSQL + RLS + Storage bucket `khas-evidence`)

## Struktur Proyek
```
khas-assessment-nextjs/
├── supabase/
│   ├── schema.sql               # Skema tabel, RLS role-based, index, bucket storage
│   └── seed.sql                 # Seed KHAS-v1.0: 8 dimensi, 44 indikator, total bobot 94
├── src/
│   ├── data/
│   │   └── khas-master-v1.ts    # Data master KHAS v1.0 (A01-H06, termasuk F01 & F04)
│   ├── lib/
│   │   ├── khas-scoring.ts      # Pure functions untuk kalkulasi poin, dimensi, KHAS & SLA CAPA
│   │   ├── khas-scoring.test.ts # Unit test engine kalkulasi
│   │   └── supabase/
│   │       ├── client.ts        # Browser client
│   │       └── server.ts        # Server component client
│   └── components/
│       └── khas/
│           └── DimensionCharts.tsx # Recharts Bar & Radar Chart
├── .env.example
└── package.json
```

## Cara Menjalankan
1. Buat project baru di Supabase, jalankan `supabase/schema.sql` lalu `supabase/seed.sql` di SQL Editor.
2. Salin `.env.example` menjadi `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Jalankan `npm install && npm run test:scoring && npm run dev`.
