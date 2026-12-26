'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  ClipboardList,
  BarChart3,
  ListChecks,
  BookOpen,
  History,
  Layers,
  Lock,
  Printer,
  Download,
  LogOut,
  Plus,
  Search,
  Paperclip,
  CheckCircle2,
  Loader2,
  Award,
  Activity,
  AlertTriangle,
  Menu,
  X,
  Building2,
  Sun,
  Moon,
  Minimize2,
  Settings,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { KHAS_DIMENSIONS_V1, KHAS_INDICATORS_V1 } from '@/data/khas-master-v1';
import {
  calculateIndicator,
  calculateKhasSummary,
  calculateDueDateFromSla,
  isCapaOverdue,
  SCORE_LABELS,
  type DimensionDef,
  type IndicatorDef,
  type ScoreValue,
  type UserRole,
  type CapaStatus,
} from '@/lib/khas-scoring';
import { DimensionCharts } from '@/components/khas/DimensionCharts';
import { GuideModule } from '@/components/khas/GuideModule';

type TabKey = 'form' | 'rekap' | 'capa' | 'panduan' | 'riwayat' | 'master';
type AssessmentStatus = 'draft' | 'checked' | 'revisi' | 'final';

interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  institution: string | null;
}

interface LocationRow {
  id: string;
  code: string;
  name: string;
  address: string | null;
  city: string | null;
  manager_name: string | null;
}

interface VersionRow {
  id: string;
  version_code: string;
  title: string;
  effective_date: string;
  status: string;
  total_dimensions: number;
  total_indicators: number;
  total_fixed_weight: number;
}

interface IndicatorDb extends IndicatorDef {
  id: string;
}

interface AssessmentRow {
  id: string;
  document_number: string;
  period_label: string;
  location_id: string;
  assessor_name: string;
  assessment_date: string;
  status: AssessmentStatus;
  assessed_count: number;
  total_indicators: number;
  final_score: number | null;
  result_category: string | null;
}

interface CapaState {
  id?: string;
  actualAction: string;
  pic: string;
  dueDate: string;
  status: CapaStatus;
}

interface AuditRow {
  id: string;
  actor_name: string;
  actor_role: string;
  action: string;
  created_at: string;
}

function getPriorityBadge(rank: number): string {
  if (rank === 1) return 'bg-red-50 text-red-700 border border-red-200';
  if (rank === 2) return 'bg-orange-50 text-orange-700 border border-orange-200';
  if (rank === 3) return 'bg-amber-50 text-amber-800 border border-amber-200';
  if (rank === 4) return 'bg-blue-50 text-blue-700 border border-blue-200';
  if (rank === 5) return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  return 'bg-slate-100 text-slate-600 border border-slate-200';
}

function getAssessmentStatusBadge(status: AssessmentStatus): string {
  if (status === 'final') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'checked') return 'bg-blue-50 text-blue-700 border-blue-200';
  if (status === 'revisi') return 'bg-amber-50 text-amber-800 border-amber-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function getRoleBadge(role: UserRole): string {
  if (role === 'super_admin') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (role === 'verifikator') return 'bg-blue-50 text-blue-700 border-blue-200';
  return 'bg-teal-50 text-teal-700 border-teal-200';
}

const NAV_ITEMS: { key: TabKey; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'form', label: '01 Form Penilaian', sub: '44 indikator baku', icon: ClipboardList },
  { key: 'rekap', label: '02 Rekap Hasil', sub: 'Grafik & KPI otomatis', icon: BarChart3 },
  { key: 'capa', label: '03 Tindak Lanjut', sub: 'CAPA & matriks SLA', icon: ListChecks },
  { key: 'panduan', label: '04 Petunjuk', sub: 'Panduan & rumus', icon: BookOpen },
  { key: 'riwayat', label: 'Riwayat & Audit', sub: 'Status & jejak log', icon: History },
  { key: 'master', label: 'Master Standar', sub: 'Lokasi & versioning', icon: Layers },
];

export default function KhasWorkspacePage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [booting, setBooting] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
const [compactMode, setCompactMode] = useState(false);
const [settingsOpen, setSettingsOpen] = useState(false);

useEffect(() => {
  const savedTheme = localStorage.getItem('khas-theme');
  const savedCompact = localStorage.getItem('khas-compact');
  if (savedTheme === 'dark') setDarkMode(true);
  if (savedCompact === 'true') setCompactMode(true);
}, []);

useEffect(() => {
  document.documentElement.classList.toggle('dark', darkMode);
  localStorage.setItem('khas-theme', darkMode ? 'dark' : 'light');
}, [darkMode]);

useEffect(() => {
  document.documentElement.classList.toggle('compact', compactMode);
  localStorage.setItem('khas-compact', compactMode ? 'true' : 'false');
}, [compactMode]);

  const [notice, setNotice] = useState('');

  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [tab, setTab] = useState<TabKey>('rekap');

  const [versions, setVersions] = useState<VersionRow[]>([]);
  const [activeVersion, setActiveVersion] = useState<VersionRow | null>(null);
  const [dimensions, setDimensions] = useState<DimensionDef[]>(KHAS_DIMENSIONS_V1);
  const [indicators, setIndicators] = useState<IndicatorDb[]>(
    KHAS_INDICATORS_V1.map((i) => ({ ...i, id: i.code }))
  );
  const [locations, setLocations] = useState<LocationRow[]>([]);

  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [assessmentStatus, setAssessmentStatus] = useState<AssessmentStatus>('draft');
  const [meta, setMeta] = useState({
    assessor: '',
    date: new Date().toISOString().slice(0, 10),
    locationId: '',
    doc: `KHAS/${new Date().getFullYear()}/001`,
    period: `TW IV ${new Date().getFullYear()}`,
  });

  const [scores, setScores] = useState<Record<string, ScoreValue>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [filesMap, setFilesMap] = useState<Record<string, string[]>>({});
  const [capaMap, setCapaMap] = useState<Record<string, CapaState>>({});

  const [history, setHistory] = useState<AssessmentRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);

  const [dimFilter, setDimFilter] = useState('ALL');
  const [quickFilter, setQuickFilter] = useState<'ALL' | 'UNASSESSED' | 'ZERO' | 'NEED_NOTE'>('ALL');
  const [search, setSearch] = useState('');
  const [capaFilterPrio, setCapaFilterPrio] = useState('ALL');
  const [histFilterStatus, setHistFilterStatus] = useState('ALL');
  const [newLoc, setNewLoc] = useState({ code: '', name: '', address: '', manager_name: '' });

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3800);
  };

  const logAudit = useCallback(
    async (action: string, entityType: string, entityId?: string | null) => {
      if (!profile) return;
      await supabase.from('audit_logs').insert({
        actor_id: profile.id,
        actor_name: profile.full_name,
        actor_role: profile.role,
        action,
        entity_type: entityType,
        entity_id: entityId || null,
      });
    },
    [profile, supabase]
  );

  const loadHistoryAndAudit = useCallback(async () => {
    const [{ data: hist }, { data: logs }] = await Promise.all([
      supabase
        .from('assessments')
        .select(
          'id, document_number, period_label, location_id, assessor_name, assessment_date, status, assessed_count, total_indicators, final_score, result_category'
        )
        .order('assessment_date', { ascending: false }),
      supabase
        .from('audit_logs')
        .select('id, actor_name, actor_role, action, created_at')
        .order('created_at', { ascending: false })
        .limit(40),
    ]);
    if (hist) setHistory(hist as AssessmentRow[]);
    if (logs) setAuditLogs(logs as AuditRow[]);
  }, [supabase]);

  const loadAssessmentDetail = useCallback(
    async (id: string, indList: IndicatorDb[]) => {
      const [{ data: aRow }, { data: respRows }, { data: capaRows }, { data: fileRows }] =
        await Promise.all([
          supabase.from('assessments').select('*').eq('id', id).single(),
          supabase.from('assessment_responses').select('*').eq('assessment_id', id),
          supabase.from('capa_items').select('*').eq('assessment_id', id),
          supabase.from('evidence_files').select('*').eq('assessment_id', id),
        ]);

      if (!aRow) return;
      setAssessmentId(aRow.id);
      setAssessmentStatus(aRow.status as AssessmentStatus);
      setMeta({
        assessor: aRow.assessor_name,
        date: aRow.assessment_date,
        locationId: aRow.location_id,
        doc: aRow.document_number,
        period: aRow.period_label,
      });

      const byId = new Map<string, IndicatorDb>();
      indList.forEach((i) => byId.set(i.id, i));

      const nextScores: Record<string, ScoreValue> = {};
      const nextNotes: Record<string, string> = {};
      (respRows || []).forEach((r) => {
        const ind = byId.get(r.indicator_id);
        if (!ind) return;
        nextScores[ind.code] = r.score === null ? null : (r.score as ScoreValue);
        if (r.evidence_note) nextNotes[ind.code] = r.evidence_note;
      });
      setScores(nextScores);
      setNotes(nextNotes);

      const nextCapa: Record<string, CapaState> = {};
      (capaRows || []).forEach((c) => {
        const ind = byId.get(c.indicator_id);
        if (!ind) return;
        nextCapa[ind.code] = {
          id: c.id,
          actualAction: c.actual_action || '',
          pic: c.pic_name || '',
          dueDate: c.due_date || '',
          status: c.progress_status as CapaStatus,
        };
      });
      setCapaMap(nextCapa);

      const nextFiles: Record<string, string[]> = {};
      const respById = new Map<string, string>();
      (respRows || []).forEach((r) => {
        const ind = byId.get(r.indicator_id);
        if (ind) respById.set(r.id, ind.code);
      });
      (fileRows || []).forEach((f) => {
        const code = f.response_id ? respById.get(f.response_id) : undefined;
        if (!code) return;
        nextFiles[code] = nextFiles[code] || [];
        nextFiles[code].push(f.file_name);
      });
      setFilesMap(nextFiles);
    },
    [supabase]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/login');
        return;
      }

      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (!active) return;
      if (prof) {
        setProfile(prof as ProfileRow);
        setMeta((prev) => ({ ...prev, assessor: prev.assessor || prof.full_name }));
      } else {
        setProfile({
          id: user.id,
          full_name: user.email || 'Pengguna',
          email: user.email || '',
          role: 'asesor',
          institution: null,
        });
      }

      const [{ data: vers }, { data: locs }] = await Promise.all([
        supabase.from('standard_versions').select('*').order('created_at', { ascending: false }),
        supabase.from('locations').select('*').eq('is_active', true).order('code'),
      ]);

      if (vers && vers.length > 0) {
        setVersions(vers as VersionRow[]);
        const act = (vers.find((v) => v.status === 'active') || vers[0]) as VersionRow;
        setActiveVersion(act);

        const [{ data: dimsDb }, { data: indsDb }] = await Promise.all([
          supabase
            .from('master_dimensions')
            .select('*')
            .eq('standard_version_id', act.id)
            .order('sort_order'),
          supabase
            .from('master_indicators')
            .select('*')
            .eq('standard_version_id', act.id)
            .order('sort_order'),
        ]);

        if (dimsDb && dimsDb.length > 0 && indsDb && indsDb.length > 0) {
          const dimCodeById = new Map<string, DimensionDef['code']>();
          const parsedDims: DimensionDef[] = dimsDb.map((d) => {
            dimCodeById.set(d.id, d.code as DimensionDef['code']);
            return {
              code: d.code as DimensionDef['code'],
              name: d.name,
              indicatorCount: d.indicator_count,
              totalWeight: d.total_weight,
            };
          });
          const parsedInds: IndicatorDb[] = indsDb.map((i) => ({
            id: i.id,
            code: i.code,
            dimensionCode: dimCodeById.get(i.dimension_id) || (i.code[0] as DimensionDef['code']),
            question: i.question,
            fulfillmentCriteria: i.fulfillment_criteria,
            fixedWeight: i.fixed_weight as 1 | 2 | 3,
            verificationMethod: i.verification_method,
            defaultCorrectiveAction: i.default_corrective_action,
          }));
          setDimensions(parsedDims);
          setIndicators(parsedInds);
        }
      }

      if (locs && locs.length > 0) {
        setLocations(locs as LocationRow[]);
        setMeta((prev) => ({ ...prev, locationId: prev.locationId || locs[0].id }));
      }

      await loadHistoryAndAudit();
      if (active) setBooting(false);
    }
    init();
    return () => {
      active = false;
    };
  }, [router, supabase, loadHistoryAndAudit]);

  const role: UserRole = profile?.role || 'asesor';
  const isFinalized = assessmentStatus === 'final';
  const canEditForm = (role === 'asesor' || role === 'super_admin') && !isFinalized;
  const canVerifyCapa = role === 'verifikator' || role === 'super_admin';

  const summary = useMemo(
    () => calculateKhasSummary(dimensions, indicators, scores),
    [dimensions, indicators, scores]
  );

  const quickCounts = useMemo(() => {
  let unassessed = 0;
  let zero = 0;
  let needNote = 0;

  for (const ind of indicators) {
    const s = scores[ind.code] ?? null;
    const noteVal = (notes[ind.code] || '').trim();
    if (s === null) unassessed++;
    if (s === 0) zero++;
    if ((s === 0 || s === 1) && noteVal.length < 5) needNote++;
  }

  return { all: indicators.length, unassessed, zero, needNote };
}, [indicators, scores, notes]);

const visibleIndicators = useMemo(() => {
  const q = search.trim().toLowerCase();
  return indicators.filter((ind) => {
    if (dimFilter !== 'ALL' && ind.dimensionCode !== dimFilter) return false;

    const s = scores[ind.code] ?? null;
    const noteVal = (notes[ind.code] || '').trim();

    if (quickFilter === 'UNASSESSED' && s !== null) return false;
    if (quickFilter === 'ZERO' && s !== 0) return false;
    if (quickFilter === 'NEED_NOTE' && !((s === 0 || s === 1) && noteVal.length < 5)) return false;

    if (!q) return true;
    return ind.code.toLowerCase().includes(q) || ind.question.toLowerCase().includes(q);
  });
}, [indicators, dimFilter, quickFilter, scores, notes, search]);

  const ensureDraftAssessment = async (): Promise<string | null> => {
    if (assessmentId) return assessmentId;
    if (!profile || !activeVersion || !meta.locationId) {
      showToast('Pastikan data master versi standar & lokasi kantin sudah tersedia di Supabase.');
      return null;
    }
    const { data, error } = await supabase
      .from('assessments')
      .insert({
        document_number: meta.doc.trim(),
        period_label: meta.period.trim(),
        standard_version_id: activeVersion.id,
        location_id: meta.locationId,
        assessor_id: profile.id,
        assessor_name: meta.assessor.trim() || profile.full_name,
        assessment_date: meta.date,
        status: 'draft',
        total_indicators: indicators.length,
      })
      .select('id')
      .single();

    if (error || !data) {
      showToast(`Gagal membuat draf: ${error?.message || 'Unknown error'}`);
      return null;
    }
    setAssessmentId(data.id);
    await logAudit(`Membuat draf assessment ${meta.doc}`, 'assessment', data.id);
    await loadHistoryAndAudit();
    return data.id;
  };

  const saveIndicatorResponse = async (
    ind: IndicatorDb,
    nextScore: ScoreValue,
    nextNote: string
  ) => {
    if (!canEditForm) return;
    setSaving(true);
    try {
      const aid = await ensureDraftAssessment();
      if (!aid) return;

      const calc = calculateIndicator(ind.fixedWeight, nextScore);
      const safeNote =
        (nextScore === 0 || nextScore === 1) && nextNote.trim().length < 5
          ? 'Temuan perlu dilengkapi catatan.'
          : nextNote.trim() || null;

      const { data: resp, error } = await supabase
        .from('assessment_responses')
        .upsert(
          {
            assessment_id: aid,
            indicator_id: ind.id,
            fixed_weight_snapshot: ind.fixedWeight,
            score: nextScore,
            score_label: nextScore !== null ? SCORE_LABELS[nextScore] : null,
            finding_category: calc.priorityLevel,
            evidence_note: safeNote,
            updated_by: profile?.id || null,
          },
          { onConflict: 'assessment_id,indicator_id' }
        )
        .select('id')
        .single();

      if (error || !resp) {
        showToast(`Gagal menyimpan ${ind.code}: ${error?.message || ''}`);
        return;
      }

      if (nextScore !== null) {
        const dueDate = calculateDueDateFromSla(meta.date, calc.slaDays);
        await supabase.from('capa_items').upsert(
          {
            assessment_id: aid,
            response_id: resp.id,
            indicator_id: ind.id,
            priority_level: calc.priorityLevel,
            priority_rank: calc.priorityRank || 5,
            sla_label: calc.slaLabel,
            sla_days: calc.slaDays,
            action_required: calc.actionRequired,
            recommended_action: calc.actionRequired
              ? ind.defaultCorrectiveAction
              : 'Pertahankan pemenuhan standar & lakukan monitoring berkala.',
            due_date: dueDate,
            progress_status: calc.defaultCapaStatus || 'Belum dimulai',
          },
          { onConflict: 'response_id' }
        );
      }

      await supabase
        .from('assessments')
        .update({
          assessed_count: summary.assessedCount,
          updated_at: new Date().toISOString(),
        })
        .eq('id', aid);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadEvidence = async (ind: IndicatorDb, file: File) => {
    const aid = await ensureDraftAssessment();
    if (!aid || !profile) return;
    setSaving(true);
    try {
      const storagePath = `${aid}/${ind.code}-${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage
        .from('khas-evidence')
        .upload(storagePath, file, { upsert: false });

      if (upErr) {
        showToast(`Upload gagal: ${upErr.message}`);
        return;
      }

      const { data: resp } = await supabase
        .from('assessment_responses')
        .select('id')
        .eq('assessment_id', aid)
        .eq('indicator_id', ind.id)
        .maybeSingle();

      await supabase.from('evidence_files').insert({
        assessment_id: aid,
        response_id: resp?.id || null,
        file_category: 'assessment_evidence',
        storage_path: storagePath,
        file_name: file.name,
        mime_type: file.type,
        file_size_bytes: file.size,
        uploaded_by: profile.id,
      });

      setFilesMap((prev) => ({
        ...prev,
        [ind.code]: [...(prev[ind.code] || []), file.name],
      }));
      showToast(`Bukti "${file.name}" tersimpan di Supabase Storage.`);
    } finally {
      setSaving(false);
    }
  };

  const handleFinalize = async () => {
    if (!canEditForm) return;
    if (summary.finalStatus !== 'FINAL') {
      showToast(`Belum lengkap: ${summary.assessedCount}/${summary.totalIndicators} indikator dinilai.`);
      return;
    }
    const missing = indicators.filter((i) => {
      const s = scores[i.code];
      return (s === 0 || s === 1) && (!notes[i.code] || notes[i.code].trim().length < 5);
    });
    if (missing.length > 0) {
      showToast(`Catatan wajib (min. 5 karakter) untuk: ${missing.map((m) => m.code).join(', ')}`);
      return;
    }

    const aid = await ensureDraftAssessment();
    if (!aid || !profile) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('assessments')
        .update({
          status: 'final',
          assessed_count: summary.assessedCount,
          final_score: summary.finalScorePercent,
          result_category: summary.resultCategory,
          finalized_at: new Date().toISOString(),
          finalized_by: profile.id,
        })
        .eq('id', aid);

      if (error) {
        showToast(`Gagal finalisasi: ${error.message}`);
        return;
      }

      setAssessmentStatus('final');
      await logAudit(
        `Memfinalisasi ${meta.doc} — ${summary.finalScorePercent}% (${summary.resultCategory})`,
        'assessment',
        aid
      );
      await loadHistoryAndAudit();
      showToast('Assessment berhasil difinalisasi dan dikunci di Supabase.');
    } finally {
      setSaving(false);
    }
  };
  const handleSubmitAssessment = async () => {
    if (!canEditForm) return;
    if (summary.finalStatus !== 'FINAL') {
      showToast(
        `Belum dapat di-submit: baru ${summary.assessedCount}/${summary.totalIndicators} indikator dinilai.`
      );
      return;
    }
    const missing = indicators.filter((i) => {
      const s = scores[i.code];
      return (s === 0 || s === 1) && (!notes[i.code] || notes[i.code].trim().length < 5);
    });
    if (missing.length > 0) {
      showToast(
        `Catatan wajib diisi (min. 5 karakter) untuk: ${missing.map((m) => m.code).join(', ')}`
      );
      return;
    }

    const aid = await ensureDraftAssessment();
    if (!aid || !profile) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('assessments')
        .update({
          status: 'checked',
          assessed_count: summary.assessedCount,
          final_score: summary.finalScorePercent,
          result_category: summary.resultCategory,
          updated_at: new Date().toISOString(),
        })
        .eq('id', aid);

      if (error) {
        showToast(`Gagal submit penilaian: ${error.message}`);
        return;
      }

      setAssessmentStatus('checked');
      await logAudit(
        `Men-submit penilaian ${meta.doc} (status CHECKED) — ${summary.finalScorePercent}%`,
        'assessment',
        aid
      );
      await loadHistoryAndAudit();
      showToast('Penilaian berhasil di-submit dan menunggu pemeriksaan Verifikator!');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateAssessmentStatus = async (id: string, nextStatus: AssessmentStatus) => {
    if (role !== 'verifikator' && role !== 'super_admin') {
      showToast('Hanya Verifikator atau Super Admin yang dapat mengubah status.');
      return;
    }
    const { error } = await supabase
      .from('assessments')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      showToast(`Gagal mengubah status: ${error.message}`);
      return;
    }
    if (id === assessmentId) setAssessmentStatus(nextStatus);
    await logAudit(`Mengubah status assessment ke "${nextStatus.toUpperCase()}"`, 'assessment', id);
    await loadHistoryAndAudit();
    showToast(`Status assessment diperbarui menjadi ${nextStatus.toUpperCase()}.`);
  };

  const handleUpdateCapa = async (ind: IndicatorDb, patch: Partial<CapaState>) => {
    const cur: CapaState = capaMap[ind.code] || {
      actualAction: '',
      pic: '',
      dueDate:
        calculateDueDateFromSla(
          meta.date,
          calculateIndicator(ind.fixedWeight, scores[ind.code] ?? null).slaDays
        ) || '',
      status: 'Belum dimulai',
    };
    const next: CapaState = { ...cur, ...patch };
    if (next.status === 'Terverifikasi' && !canVerifyCapa) {
      showToast('Hanya Verifikator atau Super Admin yang dapat memverifikasi CAPA.');
      return;
    }
    setCapaMap((prev) => ({ ...prev, [ind.code]: next }));

    if (!assessmentId) return;
    const payload: Record<string, unknown> = {
      actual_action: next.actualAction,
      pic_name: next.pic,
      due_date: next.dueDate || null,
      progress_status: next.status,
      updated_at: new Date().toISOString(),
    };
    if (next.status === 'Terverifikasi' && profile) {
      payload.verified_by = profile.id;
      payload.verified_at = new Date().toISOString();
    }
    await supabase
      .from('capa_items')
      .update(payload)
      .eq('assessment_id', assessmentId)
      .eq('indicator_id', ind.id);

    if (patch.status) {
      await logAudit(`Mengubah status CAPA ${ind.code} ke "${patch.status}"`, 'capa_item', assessmentId);
      await loadHistoryAndAudit();
    }
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== 'super_admin' || !newLoc.code.trim() || !newLoc.name.trim()) return;
    const { data, error } = await supabase
      .from('locations')
      .insert({
        code: newLoc.code.trim().toUpperCase(),
        name: newLoc.name.trim(),
        address: newLoc.address.trim() || null,
        manager_name: newLoc.manager_name.trim() || null,
        created_by: profile?.id || null,
      })
      .select()
      .single();
    if (error) {
      showToast(`Gagal menambah lokasi: ${error.message}`);
      return;
    }
    setLocations((prev) => [...prev, data as LocationRow]);
    setNewLoc({ code: '', name: '', address: '', manager_name: '' });
    showToast(`Lokasi "${data.name}" berhasil ditambahkan.`);
  };

  const handleCreateDraftVersion = async () => {
    if (role !== 'super_admin') return;
    const nextCode = `KHAS-v${versions.length + 1}.0-draft`;
    const { data, error } = await supabase
      .from('standard_versions')
      .insert({
        version_code: nextCode,
        title: `Draft Pembaruan Standar KHAS v${versions.length + 1}.0`,
        status: 'draft',
        total_dimensions: 8,
        total_indicators: 44,
        total_fixed_weight: 94,
        created_by: profile?.id || null,
      })
      .select()
      .single();
    if (error) {
      showToast(`Gagal membuat versi baru: ${error.message}`);
      return;
    }
    setVersions((prev) => [data as VersionRow, ...prev]);
    await logAudit(`Membuat draft versi standar ${nextCode}`, 'standard_version', data.id);
    await loadHistoryAndAudit();
    showToast(`Draft versi ${nextCode} berhasil dibuat.`);
  };

  const handleNewBlankAssessment = () => {
    setAssessmentId(null);
    setAssessmentStatus('draft');
    setScores({});
    setNotes({});
    setFilesMap({});
    setCapaMap({});
    setMeta((prev) => ({
      ...prev,
      doc: `KHAS/${new Date().getFullYear()}/${String(history.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().slice(0, 10),
    }));
    setTab('form');
    showToast('Formulir baru siap diisi.');
  };

  const handleExportCsv = () => {
    const rows: (string | number)[][] = [
      ['Kode', 'Dimensi', 'Bobot Tetap', 'Skor', 'Poin Diperoleh', 'Gap Poin', 'Prioritas', 'SLA', 'Catatan'],
    ];
    indicators.forEach((ind) => {
      const c = calculateIndicator(ind.fixedWeight, scores[ind.code] ?? null);
      rows.push([
        ind.code,
        ind.dimensionCode,
        ind.fixedWeight,
        c.score ?? '',
        c.earnedPoints ?? '',
        c.gapPoints ?? '',
        c.priorityLevel,
        c.slaLabel,
        (notes[ind.code] || '').replace(/"/g, '""'),
      ]);
    });
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `KHAS-${meta.doc.replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;
    a.click();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm gap-2.5">
        <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
        <span>Memuat Sistem Self-Assessment KHAS...</span>
      </div>
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.key === tab) || NAV_ITEMS[0];
  const progressPct = Math.round((summary.assessedCount / Math.max(summary.totalIndicators, 1)) * 100);

  return (
    <div className="min-h-screen bg-slate-50/70 flex">
      {/* MOBILE OVERLAY */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-slate-200/80 flex flex-col justify-between transition-transform duration-200 no-print ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 text-white flex items-center justify-center shadow-sm shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-extrabold tracking-tight text-slate-900 truncate">
                  KHAS Portal
                </h1>
                <p className="text-[11px] text-slate-500 truncate">
                  {activeVersion?.version_code || 'KHAS-v1.0'} • 44 Indikator
                </p>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Modul Utama
            </p>
            {NAV_ITEMS.map(({ key, label, sub, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  onClick={() => {
                    setTab(key);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition ${
                    active
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{label}</div>
                    <div
                      className={`text-[10px] truncate ${
                        active ? 'text-teal-100' : 'text-slate-400'
                      }`}
                    >
                      {sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Compact Progress Widget */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-600">Progres Aktif</span>
              <span className="font-bold text-teal-700">{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-[10px] text-slate-500">
              {summary.assessedCount}/{summary.totalIndicators} indikator dinilai
            </p>
          </div>
        </div>

        {/* Profile Footer */}
        <div className="p-4 border-t border-slate-200/80 space-y-3 bg-slate-50/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {(profile?.full_name || 'U').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900 truncate">{profile?.full_name}</p>
              <span
                className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${getRoleBadge(
                  role
                )}`}
              >
                {role}
              </span>
            </div>
          </div>
          <button
            onClick={() => void handleLogout()}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 bg-white text-xs font-semibold text-red-600 hover:bg-red-50 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Keluar Akun
          </button>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* GLASS TOPBAR */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200/80 no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {currentNav.label}
                </h2>
                <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                  Dokumen aktif: <span className="font-semibold text-slate-700">{meta.doc}</span> •{' '}
                  {meta.date}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {saving && (
                <span className="text-[11px] text-teal-700 font-medium inline-flex items-center gap-1 px-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="hidden sm:inline">Menyimpan...</span>
                </span>
              )}
              <span
                className={`hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${getAssessmentStatusBadge(
                  assessmentStatus
                )}`}
              >
                {assessmentStatus}
              </span> 
<div className="relative">
  <button
    type="button"
    onClick={() => setSettingsOpen((v) => !v)}
    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
    title="Menu & Pengaturan Tampilan"
  >
    <Settings className="w-3.5 h-3.5" />
    <span className="hidden sm:inline">Menu</span>
  </button>

  {settingsOpen && (
    <>
      <div
        className="fixed inset-0 z-40"
        onClick={() => setSettingsOpen(false)}
      />
      <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white shadow-xl p-1.5 z-50 space-y-0.5">
        <p className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Tampilan
        </p>
        <button
          type="button"
          onClick={() => setDarkMode((v) => !v)}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
        >
          <span className="flex items-center gap-2">
            {darkMode ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-slate-500" />
            )}
            Tema Gelap
          </span>
          <span className={`text-[10px] font-bold ${darkMode ? 'text-teal-600' : 'text-slate-400'}`}>
            {darkMode ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCompactMode((v) => !v)}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
        >
          <span className="flex items-center gap-2">
            <Minimize2 className="w-3.5 h-3.5 text-slate-500" />
            Mode Ringkas
          </span>
          <span className={`text-[10px] font-bold ${compactMode ? 'text-teal-600' : 'text-slate-400'}`}>
            {compactMode ? 'ON' : 'OFF'}
          </span>
        </button>

        <div className="my-1 border-t border-slate-100" />
        <p className="px-3 pt-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Ekspor
        </p>

        <button
          type="button"
          onClick={() => {
            setSettingsOpen(false);
            handleExportCsv();
          }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          Unduh CSV
        </button>

        <button
          type="button"
          onClick={() => {
            setSettingsOpen(false);
            window.print();
          }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
        >
          <Printer className="w-3.5 h-3.5 text-slate-500" />
          Cetak / PDF
        </button>
      </div>
    </>
  )}
</div>

            </div>
          </div>
        </header>

        {/* CONTENT */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {notice && (
            <div className="rounded-xl bg-slate-900 text-white px-4 py-3 text-xs font-medium flex items-center gap-2 shadow-lg no-print">
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {/* REKAP HASIL (DASHBOARD) */}
          {tab === 'rekap' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Nilai Akhir KHAS</p>
                    <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                      <Award className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-3xl font-extrabold tracking-tight text-slate-900 mt-3">
                    {summary.finalScorePercent !== null ? `${summary.finalScorePercent}%` : '—'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">Rata-rata setara 8 dimensi</p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Status Kelengkapan</p>
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Activity className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold tracking-tight text-slate-900 mt-3">
                    {summary.finalStatus}
                  </p>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {summary.assessedCount}/{summary.totalIndicators} indikator dinilai
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Kategori Hasil</p>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-xl font-extrabold tracking-tight text-slate-900 mt-3">
                    {summary.resultCategory}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">{summary.resultRecommendation}</p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Temuan Kritis</p>
                    <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-3xl font-extrabold tracking-tight text-red-600 mt-3">
                    {summary.priorityCounts.p1 + summary.priorityCounts.p2}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Prioritas 1: {summary.priorityCounts.p1} • Prioritas 2:{' '}
                    {summary.priorityCounts.p2}
                  </p>
                </div>
              </div>

              <DimensionCharts dimensions={summary.dimensions} />

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Rekapitulasi 8 Dimensi</h3>
                    <p className="text-[11px] text-slate-500">
                      Nilai dimensi ditahan hingga seluruh indikator pada dimensi tersebut terisi.
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                    Total Bobot Baku: 94
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Dimensi</th>
                        <th className="px-3 py-3 text-center font-semibold">Dinilai</th>
                        <th className="px-3 py-3 text-center font-semibold">Bobot</th>
                        <th className="px-3 py-3 text-center font-semibold">Poin</th>
                        <th className="px-4 py-3 font-semibold min-w-[160px]">Capaian</th>
                        <th className="px-3 py-3 font-semibold">Kategori</th>
                        <th className="px-4 py-3 text-center font-semibold">Prioritas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {summary.dimensions.map((d) => {
                        const barVal = d.scorePercent ?? 0;
                        const barColor =
                          d.scorePercent === null
                            ? 'bg-slate-200'
                            : d.scorePercent >= 90
                            ? 'bg-emerald-500'
                            : d.scorePercent >= 75
                            ? 'bg-teal-500'
                            : d.scorePercent >= 60
                            ? 'bg-amber-500'
                            : 'bg-red-500';
                        return (
                          <tr key={d.code} className="hover:bg-slate-50/60 transition">
                            <td className="px-5 py-3.5 font-semibold text-slate-900">
                              <span className="inline-flex w-6 h-6 rounded-lg bg-teal-50 text-teal-700 font-bold text-[11px] items-center justify-center mr-2">
                                {d.code}
                              </span>
                              {d.name}
                            </td>
                            <td className="px-3 py-3.5 text-center font-medium">
                              {d.assessedCount}/{d.indicatorCount}
                            </td>
                            <td className="px-3 py-3.5 text-center">{d.totalWeight}</td>
                            <td className="px-3 py-3.5 text-center font-medium">
                              {d.earnedPoints}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                                    style={{ width: `${barVal}%` }}
                                  />
                                </div>
                                <span className="text-[11px] font-bold text-slate-800 w-11 text-right">
                                  {d.scorePercent !== null ? `${d.scorePercent.toFixed(0)}%` : '—'}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-3.5 text-slate-700">{d.category}</td>
                            <td className="px-4 py-3.5 text-center">
                              {d.priorityRankOrder ? (
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px]">
                                  #{d.priorityRankOrder}
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* FORM PENILAIAN */}
          {tab === 'form' && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Form Penilaian (Self-Assessment)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Seluruh skor dan bukti tersimpan otomatis ke Supabase PostgreSQL &amp; Storage.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 no-print">
                    <button
                      onClick={handleNewBlankAssessment}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Baru
                    </button>
                    <button
                      onClick={() => void handleSubmitAssessment()}
                      disabled={!canEditForm || saving}
                      className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-50 inline-flex items-center gap-1.5 shadow-sm"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Submit Penilaian
                    </button>
                    <button
                      onClick={() => void handleFinalize()}
                      disabled={!canEditForm || saving}
                      className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-50 inline-flex items-center gap-1.5 shadow-sm"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {isFinalized ? 'Sudah Difinalisasi' : 'Finalisasi'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <input
                    value={meta.assessor}
                    disabled={!canEditForm}
                    onChange={(e) => setMeta({ ...meta, assessor: e.target.value })}
                    placeholder="Nama Asesor"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                  <input
                    type="date"
                    value={meta.date}
                    disabled={!canEditForm}
                    onChange={(e) => setMeta({ ...meta, date: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                  <select
                    value={meta.locationId}
                    disabled={!canEditForm}
                    onChange={(e) => setMeta({ ...meta, locationId: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    {locations.length === 0 && <option value="">Belum ada lokasi kantin</option>}
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                  <input
                    value={meta.doc}
                    disabled={!canEditForm}
                    onChange={(e) => setMeta({ ...meta, doc: e.target.value })}
                    placeholder="Nomor Dokumen / Periode"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 no-print">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setDimFilter('ALL')}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                      dimFilter === 'ALL'
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Semua ({indicators.length})
                  </button>
                  {dimensions.map((d) => (
                    <button
                      key={d.code}
                      onClick={() => setDimFilter(d.code)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                        dimFilter === d.code
                          ? 'bg-teal-600 text-white shadow-sm'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {d.code} ({d.indicatorCount})
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari kode atau indikator..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>
<div className="flex flex-wrap items-center gap-2 no-print">
  <span className="text-[11px] font-semibold text-slate-500 mr-1">Filter cepat:</span>
  {(
    [
      {
        key: 'ALL',
        label: `Semua (${quickCounts.all})`,
        active: 'bg-slate-800 text-white border-slate-800',
        idle: 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
      },
      {
        key: 'UNASSESSED',
        label: `Belum Dinilai (${quickCounts.unassessed})`,
        active: 'bg-slate-600 text-white border-slate-600',
        idle: 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
      },
      {
        key: 'ZERO',
        label: `Skor 0 (${quickCounts.zero})`,
        active: 'bg-rose-600 text-white border-rose-600',
        idle: 'bg-white text-rose-600 border-rose-200 hover:bg-rose-50',
      },
      {
        key: 'NEED_NOTE',
        label: `Butuh Catatan (${quickCounts.needNote})`,
        active: 'bg-amber-500 text-white border-amber-500',
        idle: 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50',
      },
    ] as const
  ).map((item) => (
    <button
      key={item.key}
      onClick={() => setQuickFilter(item.key)}
      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
        quickFilter === item.key ? item.active : item.idle
      }`}
    >
      {item.label}
    </button>
  ))}
</div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm divide-y divide-slate-100">
                {visibleIndicators.map((ind) => {
                  const s = scores[ind.code] ?? null;
                  const c = calculateIndicator(ind.fixedWeight, s);
                  const noteVal = notes[ind.code] || '';
                  const needNote = (s === 0 || s === 1) && noteVal.trim().length < 5;
                  const files = filesMap[ind.code] || [];
                  return (
                    <div
                      key={ind.code}
                      className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 hover:bg-slate-50/40 transition"
                    >
                      <div className="lg:col-span-5 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-bold">
                            {ind.code}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold border border-slate-200">
                            Bobot {ind.fixedWeight}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-[11px] font-medium">
                            {ind.verificationMethod}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 leading-relaxed">
                          {ind.question}
                        </p>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          <strong className="text-slate-600">Kriteria:</strong>{' '}
                          {ind.fulfillmentCriteria}
                        </p>
                      </div>

                      <div className="lg:col-span-3 space-y-2">
                        <select
                          disabled={!canEditForm}
                          value={s === null ? '' : String(s)}
                          onChange={(e) => {
                            const next =
                              e.target.value === '' ? null : (Number(e.target.value) as ScoreValue);
                            setScores((prev) => ({ ...prev, [ind.code]: next }));
                            void saveIndicatorResponse(ind, next, noteVal);
                          }}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        >
                          <option value="">— Belum Dinilai —</option>
                          <option value="0">0 - Tidak ada</option>
                          <option value="1">1 - Sudah ada, tapi tidak semua</option>
                          <option value="2">2 - Sudah ada lengkap</option>
                        </select>
                        <div className="flex justify-between text-[11px] text-slate-500 px-1">
                          <span>
                            Poin: <strong className="text-slate-900">{c.earnedPoints ?? '—'}</strong>
                          </span>
                          <span>
                            Gap: <strong className="text-slate-900">{c.gapPoints ?? '—'}</strong>
                          </span>
                        </div>
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getPriorityBadge(
                            c.priorityRank
                          )}`}
                        >
                          {c.priorityLevel}
                        </span>
                      </div>

                      <div className="lg:col-span-4 space-y-2">
                        <textarea
                          rows={2}
                          disabled={!canEditForm}
                          value={noteVal}
                          onChange={(e) =>
                            setNotes((prev) => ({ ...prev, [ind.code]: e.target.value }))
                          }
                          onBlur={() => void saveIndicatorResponse(ind, s, notes[ind.code] || '')}
                          placeholder={
                            s === 0 || s === 1
                              ? 'WAJIB isi catatan/temuan untuk skor 0 atau 1...'
                              : 'Catatan / bukti observasi (opsional)'
                          }
                          className={`w-full rounded-xl border px-3 py-2 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none ${
                            needNote ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                          }`}
                        />
                        <div className="flex items-center gap-2 flex-wrap no-print">
                          <label
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer transition ${
                              !canEditForm ? 'opacity-50 pointer-events-none' : ''
                            }`}
                          >
                            <Paperclip className="w-3 h-3" /> Unggah Bukti
                            <input
                              type="file"
                              className="hidden"
                              accept="image/*,.pdf"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleUploadEvidence(ind, file);
                              }}
                            />
                          </label>
                          {files.map((fn, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200"
                            >
                              {fn}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TINDAK LANJUT & CAPA */}
          {tab === 'capa' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Tindak Lanjut &amp; CAPA Otomatis
                  </h3>
                  <p className="text-xs text-slate-500">
                    Status <em>Terverifikasi</em> hanya dapat ditetapkan oleh Verifikator / Super
                    Admin.
                  </p>
                </div>
                <select
                  value={capaFilterPrio}
                  onChange={(e) => setCapaFilterPrio(e.target.value)}
                  className="text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white font-medium"
                >
                  <option value="ALL">Semua Prioritas</option>
                  <option value="NEED_ACTION">Wajib Tindak Lanjut (Skor &lt; 2)</option>
                  <option value="1">Prioritas 1 - Kritis</option>
                  <option value="2">Prioritas 2 - Tinggi</option>
                  <option value="3">Prioritas 3 - Sedang</option>
                  <option value="4">Prioritas 4 - Rendah</option>
                </select>
              </div>

              {indicators
                .filter((ind) => {
                  const s = scores[ind.code] ?? null;
                  if (s === null) return false;
                  const c = calculateIndicator(ind.fixedWeight, s);
                  if (capaFilterPrio === 'NEED_ACTION') return c.actionRequired;
                  if (['1', '2', '3', '4'].includes(capaFilterPrio))
                    return String(c.priorityRank) === capaFilterPrio;
                  return true;
                })
                .map((ind) => {
                  const c = calculateIndicator(ind.fixedWeight, scores[ind.code] ?? null);
                  const entry = capaMap[ind.code] || {
                    actualAction: '',
                    pic: '',
                    dueDate: calculateDueDateFromSla(meta.date, c.slaDays) || '',
                    status: c.defaultCapaStatus || 'Belum dimulai',
                  };
                  const overdue =
                    c.actionRequired && isCapaOverdue(entry.dueDate, entry.status, meta.date);
                  return (
                    <div
                      key={ind.code}
                      className={`bg-white rounded-2xl border p-5 shadow-sm space-y-3 ${
                        overdue ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200/80'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-bold">
                          {ind.code}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getPriorityBadge(
                            c.priorityRank
                          )}`}
                        >
                          {c.priorityLevel}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500">
                          SLA: {c.slaLabel}
                        </span>
                        {overdue && (
                          <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                            LEWAT SLA
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-900">{ind.question}</p>
                      {c.actionRequired ? (
                        <>
                          <p className="text-[11px] text-teal-900 bg-teal-50/80 border border-teal-100 rounded-xl px-3 py-2">
                            <strong>Rekomendasi Standar KHAS:</strong> {ind.defaultCorrectiveAction}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                            <input
                              value={entry.actualAction}
                              onChange={(e) =>
                                void handleUpdateCapa(ind, { actualAction: e.target.value })
                              }
                              placeholder="Rencana / Tindakan Aktual"
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                            />
                            <input
                              value={entry.pic}
                              onChange={(e) => void handleUpdateCapa(ind, { pic: e.target.value })}
                              placeholder="PIC Penanggung Jawab"
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                            />
                            <input
                              type="date"
                              value={entry.dueDate}
                              onChange={(e) =>
                                void handleUpdateCapa(ind, { dueDate: e.target.value })
                              }
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                            />
                            <select
                              value={entry.status}
                              onChange={(e) =>
                                void handleUpdateCapa(ind, {
                                  status: e.target.value as CapaStatus,
                                })
                              }
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
                            >
                              <option value="Belum dimulai">Belum dimulai</option>
                              <option value="Dalam proses">Dalam proses</option>
                              <option value="Selesai">Selesai</option>
                              <option value="Terverifikasi" disabled={!canVerifyCapa}>
                                Terverifikasi
                              </option>
                            </select>
                          </div>
                        </>
                      ) : (
                        <p className="text-[11px] font-medium text-emerald-700">
                          Sesuai Standar — lakukan pemantauan rutin.
                        </p>
                      )}
                    </div>
                  );
                })}
            </div>
          )}

          {/* PETUNJUK */}
          {tab === 'panduan' && <GuideModule />}

          {/* RIWAYAT & AUDIT */}
          {tab === 'riwayat' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Riwayat Assessment</h3>
                    <p className="text-[11px] text-slate-500">
                      Status alur kerja: DRAFT → CHECKED → REVISI → FINAL
                    </p>
                  </div>
                  <select
                    value={histFilterStatus}
                    onChange={(e) => setHistFilterStatus(e.target.value)}
                    className="text-xs border border-slate-300 rounded-xl px-3 py-1.5 bg-white font-semibold"
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="draft">DRAFT</option>
                    <option value="checked">CHECKED</option>
                    <option value="revisi">REVISI</option>
                    <option value="final">FINAL</option>
                  </select>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider">
                      <tr>
                        <th className="px-5 py-3 font-semibold">No. Dokumen</th>
                        <th className="px-4 py-3 font-semibold">Tanggal</th>
                        <th className="px-4 py-3 font-semibold">Asesor</th>
                        <th className="px-4 py-3 text-center font-semibold">Nilai</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Kategori</th>
                        <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {history
                        .filter((h) => histFilterStatus === 'ALL' || h.status === histFilterStatus)
                        .map((h) => (
                          <tr key={h.id} className="hover:bg-slate-50/60 transition">
                            <td className="px-5 py-3.5 font-semibold text-slate-900">
                              {h.document_number}
                            </td>
                            <td className="px-4 py-3.5 text-slate-600">{h.assessment_date}</td>
                            <td className="px-4 py-3.5 text-slate-700">{h.assessor_name}</td>
                            <td className="px-4 py-3.5 text-center font-bold text-slate-900">
                              {h.final_score !== null ? `${h.final_score}%` : '—'}
                            </td>
                            <td className="px-4 py-3.5">
                              {role === 'verifikator' || role === 'super_admin' ? (
                                <select
                                  value={h.status}
                                  onChange={(e) =>
                                    void handleUpdateAssessmentStatus(
                                      h.id,
                                      e.target.value as AssessmentStatus
                                    )
                                  }
                                  className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer focus:outline-none ${getAssessmentStatusBadge(
                                    h.status
                                  )}`}
                                >
                                  <option value="draft">DRAFT</option>
                                  <option value="checked">CHECKED</option>
                                  <option value="revisi">REVISI</option>
                                  <option value="final">FINAL</option>
                                </select>
                              ) : (
                                <span
                                  className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${getAssessmentStatusBadge(
                                    h.status
                                  )}`}
                                >
                                  {h.status}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-slate-700">
                              {h.result_category || '—'}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <button
                                onClick={async () => {
                                  await loadAssessmentDetail(h.id, indicators);
                                  setTab('form');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-teal-50 text-teal-700 font-semibold hover:bg-teal-100 transition"
                              >
                                Buka
                              </button>
                            </td>
                          </tr>
                        ))}
                      {history.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                            Belum ada assessment tersimpan di Supabase.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900">Audit Log Aktivitas</h3>
                </div>
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {auditLogs.map((l) => (
                    <div
                      key={l.id}
                      className="px-6 py-3 text-xs flex flex-wrap justify-between gap-2 hover:bg-slate-50/50"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-900">{l.actor_name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold uppercase">
                          {l.actor_role}
                        </span>
                        <span className="text-slate-700">{l.action}</span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(l.created_at).toLocaleString('id-ID')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* MASTER STANDAR */}
          {tab === 'master' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Master Standar &amp; Versioning
                    </h3>
                    <p className="text-xs text-slate-500">
                      Khusus <strong>Super Admin</strong> untuk menambah versi baru tanpa merusak
                      histori assessment lama.
                    </p>
                  </div>
                  <button
                    onClick={() => void handleCreateDraftVersion()}
                    disabled={role !== 'super_admin'}
                    className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-40 inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" /> Buat Draft Versi Baru
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {versions.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>{v.version_code}</span>
                        <span className="uppercase text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {v.status}
                        </span>
                      </div>
                      <p className="text-slate-700">{v.title}</p>
                      <p className="text-slate-500">
                        {v.total_dimensions} Dimensi • {v.total_indicators} Indikator • Bobot{' '}
                        {v.total_fixed_weight}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {role === 'super_admin' && (
                <form
                  onSubmit={(e) => void handleAddLocation(e)}
                  className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">Tambah Lokasi / Kantin Baru</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      required
                      value={newLoc.code}
                      onChange={(e) => setNewLoc({ ...newLoc, code: e.target.value })}
                      placeholder="Kode (mis. KNT-04)"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      required
                      value={newLoc.name}
                      onChange={(e) => setNewLoc({ ...newLoc, name: e.target.value })}
                      placeholder="Nama Kantin"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      value={newLoc.manager_name}
                      onChange={(e) => setNewLoc({ ...newLoc, manager_name: e.target.value })}
                      placeholder="Penanggung Jawab"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-slate-900 text-white text-xs font-semibold px-4 py-2 hover:bg-slate-800 transition"
                    >
                      Simpan Lokasi
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
