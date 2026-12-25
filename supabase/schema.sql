-- ============================================================================
-- SISTEM SELF-ASSESSMENT OTOMATIS — KANTIN SEHAT, AMAN, DAN HALAL (KHAS)
-- Database Schema for Supabase (PostgreSQL 15+)
-- Prinsip: Versioning standar (immutable snapshot) + RLS Role-Based Access
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. ENUM TYPES
do $$ begin
  create type user_role as enum ('super_admin', 'asesor', 'verifikator');
exception when duplicate_object then null; end $$;

do $$ begin
  create type standard_status as enum ('draft', 'active', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type assessment_status as enum ('draft', 'final');
exception when duplicate_object then null; end $$;

do $$ begin
  create type capa_progress_status as enum (
    'Belum dimulai',
    'Dalam proses',
    'Selesai',
    'Terverifikasi'
  );
exception when duplicate_object then null; end $$;

-- 2. PROFILES (Linked to Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role user_role not null default 'asesor',
  institution text,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. LOCATIONS / KANTIN
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  address text,
  city text,
  manager_name text,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. MASTER STANDARD VERSIONS (Versioning agar histori lama tidak rusak)
create table if not exists public.standard_versions (
  id uuid primary key default gen_random_uuid(),
  version_code text not null unique, -- e.g. 'KHAS-v1.0'
  title text not null,
  description text,
  effective_date date not null default current_date,
  status standard_status not null default 'draft',
  total_dimensions int not null default 8,
  total_indicators int not null default 44,
  total_fixed_weight int not null default 94,
  created_by uuid references public.profiles(id),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

-- 5. MASTER DIMENSIONS (8 Dimensi Setara per versi standar)
create table if not exists public.master_dimensions (
  id uuid primary key default gen_random_uuid(),
  standard_version_id uuid not null references public.standard_versions(id) on delete restrict,
  code char(1) not null check (code in ('A','B','C','D','E','F','G','H')),
  name text not null,
  indicator_count int not null check (indicator_count > 0),
  total_weight int not null check (total_weight > 0),
  sort_order int not null,
  unique (standard_version_id, code)
);

-- 6. MASTER INDICATORS (44 Indikator PATEN per versi standar)
create table if not exists public.master_indicators (
  id uuid primary key default gen_random_uuid(),
  standard_version_id uuid not null references public.standard_versions(id) on delete restrict,
  dimension_id uuid not null references public.master_dimensions(id) on delete restrict,
  code text not null, -- e.g. A01..A12, F01, F04
  question text not null,
  fulfillment_criteria text not null,
  fixed_weight int not null check (fixed_weight in (1, 2, 3)),
  verification_method text not null, -- Observasi / Wawancara / Dokumen
  default_corrective_action text not null,
  sort_order int not null,
  is_active boolean not null default true,
  unique (standard_version_id, code)
);

-- 7. ASSESSMENTS (Header Formulir Penilaian)
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  document_number text not null unique,
  period_label text not null, -- e.g. 'TW IV 2026'
  standard_version_id uuid not null references public.standard_versions(id) on delete restrict,
  location_id uuid not null references public.locations(id) on delete restrict,
  assessor_id uuid not null references public.profiles(id) on delete restrict,
  assessor_name text not null,
  assessment_date date not null,
  status assessment_status not null default 'draft',
  -- Cached summary fields (updated atomically on save/finalize)
  assessed_count int not null default 0,
  total_indicators int not null default 44,
  final_score numeric(5,2), -- NULL if incomplete (BELUM FINAL)
  result_category text,
  notes text,
  finalized_at timestamptz,
  finalized_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. ASSESSMENT RESPONSES (Jawaban per Indikator)
create table if not exists public.assessment_responses (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  indicator_id uuid not null references public.master_indicators(id) on delete restrict,
  -- Snapshot nilai paten saat assessment dibuat agar kebal dari perubahan master
  fixed_weight_snapshot int not null check (fixed_weight_snapshot in (1, 2, 3)),
  score int check (score in (0, 1, 2)), -- NULL = Belum Dinilai
  score_label text,
  earned_points numeric(5,2) generated always as (
    case when score is null then null else (fixed_weight_snapshot * score / 2.0) end
  ) stored,
  gap_points numeric(5,2) generated always as (
    case when score is null then null else (fixed_weight_snapshot - (fixed_weight_snapshot * score / 2.0)) end
  ) stored,
  finding_category text,
  evidence_note text,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  unique (assessment_id, indicator_id),
  -- Validasi: catatan wajib jika skor 0 atau 1
  constraint chk_note_required_for_gap check (
    score is null or score = 2 or (evidence_note is not null and length(trim(evidence_note)) >= 5)
  )
);

-- 9. EVIDENCE FILES (Supabase Storage Metadata)
create table if not exists public.evidence_files (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  response_id uuid references public.assessment_responses(id) on delete cascade,
  capa_id uuid, -- FK ditambahkan setelah tabel capa_items
  file_category text not null check (file_category in ('assessment_evidence', 'capa_evidence')),
  storage_path text not null,
  file_name text not null,
  mime_type text,
  file_size_bytes bigint,
  uploaded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 10. CAPA ITEMS (Tindak Lanjut Otomatis dari Form Penilaian)
create table if not exists public.capa_items (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  response_id uuid not null unique references public.assessment_responses(id) on delete cascade,
  indicator_id uuid not null references public.master_indicators(id) on delete restrict,
  priority_level text not null, -- 'Prioritas 1 - Kritis', etc.
  priority_rank int not null check (priority_rank between 1 and 5), -- 1..4 kritis-rendah, 5 sesuai standar
  sla_label text not null,
  sla_days int, -- 7, 14, 30, 60, or NULL for rutin
  action_required boolean not null default true,
  recommended_action text,
  actual_action text,
  pic_name text,
  due_date date,
  progress_status capa_progress_status not null default 'Belum dimulai',
  verification_note text,
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.evidence_files
  drop constraint if exists evidence_files_capa_id_fkey;
alter table public.evidence_files
  add constraint evidence_files_capa_id_fkey
  foreign key (capa_id) references public.capa_items(id) on delete cascade;

-- 11. AUDIT LOGS
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  actor_name text not null,
  actor_role user_role not null,
  action text not null, -- e.g. 'CREATE_ASSESSMENT', 'FINALIZE_ASSESSMENT', 'VERIFY_CAPA'
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- INDEXES
create index if not exists idx_assessments_location on public.assessments(location_id);
create index if not exists idx_assessments_date on public.assessments(assessment_date desc);
create index if not exists idx_assessments_status on public.assessments(status);
create index if not exists idx_responses_assessment on public.assessment_responses(assessment_id);
create index if not exists idx_capa_assessment on public.capa_items(assessment_id);
create index if not exists idx_capa_priority on public.capa_items(priority_rank, progress_status);
create index if not exists idx_audit_entity on public.audit_logs(entity_type, entity_id);

-- HELPER FUNCTION FOR ROLE
create or replace function public.current_user_role()
returns user_role
language sql stable security definer
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.locations enable row level security;
alter table public.standard_versions enable row level security;
alter table public.master_dimensions enable row level security;
alter table public.master_indicators enable row level security;
alter table public.assessments enable row level security;
alter table public.assessment_responses enable row level security;
alter table public.evidence_files enable row level security;
alter table public.capa_items enable row level security;
alter table public.audit_logs enable row level security;

-- Read policies (authenticated users)
create policy "Read profiles" on public.profiles for select to authenticated using (true);
create policy "Update own profile" on public.profiles for update to authenticated using (id = auth.uid());
create policy "Admin manage profiles" on public.profiles for all to authenticated
  using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

create policy "Read locations" on public.locations for select to authenticated using (true);
create policy "Admin manage locations" on public.locations for all to authenticated
  using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

-- Master instrumen bersifat PATEN (read-only bagi asesor & verifikator)
create policy "Read standard versions" on public.standard_versions for select to authenticated using (true);
create policy "Admin manage standard versions" on public.standard_versions for all to authenticated
  using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

create policy "Read master dimensions" on public.master_dimensions for select to authenticated using (true);
create policy "Admin manage master dimensions" on public.master_dimensions for all to authenticated
  using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

create policy "Read master indicators" on public.master_indicators for select to authenticated using (true);
create policy "Admin manage master indicators" on public.master_indicators for all to authenticated
  using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

-- Assessments & Responses
create policy "Read assessments" on public.assessments for select to authenticated using (true);
create policy "Asesor/Admin create assessments" on public.assessments for insert to authenticated
  with check (public.current_user_role() in ('super_admin', 'asesor'));
create policy "Asesor/Admin update draft assessments" on public.assessments for update to authenticated
  using (
    public.current_user_role() = 'super_admin'
    or (public.current_user_role() = 'asesor' and status = 'draft' and assessor_id = auth.uid())
  );

create policy "Read responses" on public.assessment_responses for select to authenticated using (true);
create policy "Asesor/Admin write responses" on public.assessment_responses for all to authenticated
  using (public.current_user_role() in ('super_admin', 'asesor'))
  with check (public.current_user_role() in ('super_admin', 'asesor'));

create policy "Read evidence" on public.evidence_files for select to authenticated using (true);
create policy "Upload evidence" on public.evidence_files for insert to authenticated
  with check (public.current_user_role() in ('super_admin', 'asesor', 'verifikator'));

create policy "Read capa" on public.capa_items for select to authenticated using (true);
create policy "Manage capa" on public.capa_items for all to authenticated
  using (public.current_user_role() in ('super_admin', 'asesor', 'verifikator'))
  with check (public.current_user_role() in ('super_admin', 'asesor', 'verifikator'));

create policy "Read audit logs" on public.audit_logs for select to authenticated using (true);
create policy "Insert audit logs" on public.audit_logs for insert to authenticated with check (true);

-- STORAGE BUCKET SETUP (jalankan di SQL Editor Supabase)
insert into storage.buckets (id, name, public)
values ('khas-evidence', 'khas-evidence', false)
on conflict (id) do nothing;
