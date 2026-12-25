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
type AssessmentStatus = 'draft' | 'checked' | 'revisi' | 'final';

interface AssessmentRow {
  id: string;
  document_number: string;
  period_label: string;
  location_id: string;
  assessor_name: string;
  assessment_date: string;
  AssessmentStatus: 'draft' | 'checked' | 'revisi' | 'final';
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

function getBadgeClass(rank: number): string {
  if (rank === 1) return 'bg-red-100 text-red-800 border border-red-200';
  if (rank === 2) return 'bg-orange-100 text-orange-800 border border-orange-200';
  if (rank === 3) return 'bg-yellow-100 text-yellow-800 border border-yellow-200';
  if (rank === 4) return 'bg-blue-100 text-blue-800 border border-blue-200';
  if (rank === 5) return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
  return 'bg-slate-100 text-slate-600 border border-slate-200';
}

export default function KhasWorkspacePage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [booting, setBooting] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [tab, setTab] = useState<TabKey>('form');

  // Master data from Supabase
  const [versions, setVersions] = useState<VersionRow[]>([]);
  const [activeVersion, setActiveVersion] = useState<VersionRow | null>(null);
  const [dimensions, setDimensions] = useState<DimensionDef[]>(KHAS_DIMENSIONS_V1);
  const [indicators, setIndicators] = useState<IndicatorDb[]>(
    KHAS_INDICATORS_V1.map((i) => ({ ...i, id: i.code }))
  );
  const [locations, setLocations] = useState<LocationRow[]>([]);

  // Active assessment
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [isFinalized, setIsFinalized] = useState(false);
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

  // History & Audit
  const [history, setHistory] = useState<AssessmentRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);

  // Filters
  const [dimFilter, setDimFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [capaFilterPrio, setCapaFilterPrio] = useState('ALL');
  const [histFilterStatus, setHistFilterStatus] = useState('ALL');

  // New location form (Super Admin)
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
      setIsFinalized(aRow.status === 'final');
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

  // Initial Auth + Master Data Load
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
  const canEditForm = (role === 'asesor' || role === 'super_admin') && !isFinalized;
  const canVerifyCapa = role === 'verifikator' || role === 'super_admin';

  const summary = useMemo(
    () => calculateKhasSummary(dimensions, indicators, scores),
    [dimensions, indicators, scores]
  );

  const visibleIndicators = useMemo(() => {
    const q = search.trim().toLowerCase();
    return indicators.filter((ind) => {
      if (dimFilter !== 'ALL' && ind.dimensionCode !== dimFilter) return false;
      if (!q) return true;
      return (
        ind.code.toLowerCase().includes(q) ||
        ind.question.toLowerCase().includes(q)
      );
    });
  }, [indicators, dimFilter, search]);

  const ensureDraftAssessment = async (): Promise<string | null> => {
    if (assessmentId) return assessmentId;
    if (!profile || !activeVersion || !meta.locationId) {
      showToast('Pastikan data master versi standar & lokasi kantin sudah di-seed di Supabase.');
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

      setIsFinalized(true);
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
    await logAudit(`Mengubah status assessment ke "${nextStatus.toUpperCase()}"`, 'assessment', id);
    await loadHistoryAndAudit();
    showToast(`Status assessment diperbarui menjadi ${nextStatus.toUpperCase()}.`);
  };

  const handleUpdateCapa = async (ind: IndicatorDb, patch: Partial<CapaState>) => {
    const cur: CapaState = capaMap[ind.code] || {
      actualAction: '',
      pic: '',
      dueDate: calculateDueDateFromSla(meta.date, calculateIndicator(ind.fixedWeight, scores[ind.code] ?? null).slaDays) || '',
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
    setIsFinalized(false);
    setScores({});
    setNotes({});
    setFilesMap({});
    setCapaMap({});
    setMeta((prev) => ({
      ...prev,
      doc: `KHAS/${new Date().getFullYear()}/${String(history.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().slice(0, 10),
    }));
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
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
        Memuat Sistem KHAS &amp; Supabase...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base sm:text-lg font-bold text-slate-900">
                    Sistem Self-Assessment KHAS
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                    <Lock className="w-3 h-3" /> {activeVersion?.version_code || 'KHAS-v1.0'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {profile?.full_name} • Peran: <strong className="uppercase">{role}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {saving && (
                <span className="text-[11px] text-teal-700 inline-flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Menyimpan...
                </span>
              )}
              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Printer className="w-3.5 h-3.5" /> Laporan PDF
              </button>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <LogOut className="w-3.5 h-3.5" /> Keluar
              </button>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 overflow-x-auto pb-2.5">
            {(
              [
                ['form', '01 Form Penilaian', ClipboardList],
                ['rekap', '02 Rekap Hasil', BarChart3],
                ['capa', '03 Tindak Lanjut & CAPA', ListChecks],
                ['panduan', '04 Petunjuk', BookOpen],
                ['riwayat', 'Riwayat & Audit', History],
                ['master', 'Master Standar', Layers],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition ${
                  tab === key
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {notice && (
          <div className="rounded-xl bg-slate-900 text-white px-4 py-2.5 text-xs font-medium flex items-center gap-2 no-print">
            <CheckCircle2 className="w-4 h-4 text-teal-400" /> {notice}
          </div>
        )}

        {tab === 'form' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Modul 01 — Form Penilaian (Terhubung Supabase)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Setiap pilihan skor &amp; bukti otomatis disimpan ke PostgreSQL dan Storage.
                  </p>
                </div>
                <div className="flex items-center gap-2 no-print">
                  <button
                    onClick={handleNewBlankAssessment}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Baru
                  </button>
                  <button
                    onClick={handleFinalize}
                    disabled={!canEditForm || saving}
                    className="px-3.5 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-50 inline-flex items-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />{' '}
                    {isFinalized ? 'Sudah Difinalisasi' : 'Finalisasi Assessment'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  value={meta.assessor}
                  disabled={!canEditForm}
                  onChange={(e) => setMeta({ ...meta, assessor: e.target.value })}
                  placeholder="Nama Asesor"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="date"
                  value={meta.date}
                  disabled={!canEditForm}
                  onChange={(e) => setMeta({ ...meta, date: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <select
                  value={meta.locationId}
                  disabled={!canEditForm}
                  onChange={(e) => setMeta({ ...meta, locationId: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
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
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                <span>
                  Kelengkapan:{' '}
                  <strong className="text-teal-700">
                    {summary.assessedCount}/{summary.totalIndicators} indikator
                  </strong>
                </span>
                <span>
                  Status:{' '}
                  <strong>{isFinalized ? 'FINAL (TERKUNCI)' : summary.finalStatus}</strong>
                </span>
                <span>
                  Nilai Akhir:{' '}
                  <strong className="text-teal-700">
                    {summary.finalScorePercent !== null
                      ? `${summary.finalScorePercent}% • ${summary.resultCategory}`
                      : '—'}
                  </strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 no-print">
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setDimFilter('ALL')}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                    dimFilter === 'ALL'
                      ? 'bg-teal-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  Semua ({indicators.length})
                </button>
                {dimensions.map((d) => (
                  <button
                    key={d.code}
                    onClick={() => setDimFilter(d.code)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      dimFilter === d.code
                        ? 'bg-teal-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600'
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
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
              {visibleIndicators.map((ind) => {
                const s = scores[ind.code] ?? null;
                const c = calculateIndicator(ind.fixedWeight, s);
                const noteVal = notes[ind.code] || '';
                const needNote = (s === 0 || s === 1) && noteVal.trim().length < 5;
                const files = filesMap[ind.code] || [];
                return (
                  <div key={ind.code} className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                    <div className="lg:col-span-5 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[11px] font-bold">
                          {ind.code}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold border border-slate-200">
                          Bobot: {ind.fixedWeight}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 text-[11px]">
                          {ind.verificationMethod}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900">{ind.question}</p>
                      <p className="text-[11px] text-slate-500">
                        <strong>Kriteria:</strong> {ind.fulfillmentCriteria}
                      </p>
                    </div>

                    <div className="lg:col-span-3 space-y-1.5">
                      <select
                        disabled={!canEditForm}
                        value={s === null ? '' : String(s)}
                        onChange={(e) => {
                          const next =
                            e.target.value === '' ? null : (Number(e.target.value) as ScoreValue);
                          setScores((prev) => ({ ...prev, [ind.code]: next }));
                          void saveIndicatorResponse(ind, next, noteVal);
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold"
                      >
                        <option value="">— Belum Dinilai —</option>
                        <option value="0">0 - Tidak ada</option>
                        <option value="1">1 - Sudah ada, tapi tidak semua</option>
                        <option value="2">2 - Sudah ada lengkap</option>
                      </select>
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>Poin: {c.earnedPoints ?? '—'}</span>
                        <span>Gap: {c.gapPoints ?? '—'}</span>
                      </div>
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${getBadgeClass(
                          c.priorityRank
                        )}`}
                      >
                        {c.priorityLevel}
                      </span>
                    </div>

                    <div className="lg:col-span-4 space-y-1.5">
                      <textarea
                        rows={2}
                        disabled={!canEditForm}
                        value={noteVal}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [ind.code]: e.target.value }))}
                        onBlur={() => void saveIndicatorResponse(ind, s, notes[ind.code] || '')}
                        placeholder={
                          s === 0 || s === 1
                            ? 'WAJIB isi catatan/temuan untuk skor 0 atau 1...'
                            : 'Catatan / bukti observasi (opsional)'
                        }
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${
                          needNote ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                        }`}
                      />
                      <div className="flex items-center gap-2 flex-wrap no-print">
                        <label
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer ${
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
                            className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200"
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

        {tab === 'rekap' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">Nilai Akhir KHAS</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {summary.finalScorePercent !== null ? `${summary.finalScorePercent}%` : '—'}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">Status Akhir</p>
                <p className="text-2xl font-bold text-teal-700 mt-1">{summary.finalStatus}</p>
                <p className="text-[11px] text-slate-500">
                  {summary.assessedCount}/{summary.totalIndicators} indikator dinilai
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">Kategori Hasil</p>
                <p className="text-xl font-bold text-slate-900 mt-1">{summary.resultCategory}</p>
                <p className="text-[11px] text-slate-500">{summary.resultRecommendation}</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">Temuan Kritis</p>
                <p className="text-2xl font-bold text-red-700 mt-1">
                  {summary.priorityCounts.p1 + summary.priorityCounts.p2}
                </p>
                <p className="text-[11px] text-slate-500">
                  P1: {summary.priorityCounts.p1} • P2: {summary.priorityCounts.p2}
                </p>
              </div>
            </div>

            <DimensionCharts dimensions={summary.dimensions} />

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Dimensi</th>
                    <th className="px-3 py-3 text-center">Indikator</th>
                    <th className="px-3 py-3 text-center">Dinilai</th>
                    <th className="px-3 py-3 text-center">Bobot</th>
                    <th className="px-3 py-3 text-center">Poin</th>
                    <th className="px-3 py-3 text-center">Nilai (%)</th>
                    <th className="px-3 py-3">Kelengkapan</th>
                    <th className="px-3 py-3">Kategori</th>
                    <th className="px-3 py-3 text-center">Prioritas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.dimensions.map((d) => (
                    <tr key={d.code}>
                      <td className="px-4 py-3 font-semibold">
                        {d.code}. {d.name}
                      </td>
                      <td className="px-3 py-3 text-center">{d.indicatorCount}</td>
                      <td className="px-3 py-3 text-center">{d.assessedCount}</td>
                      <td className="px-3 py-3 text-center">{d.totalWeight}</td>
                      <td className="px-3 py-3 text-center">{d.earnedPoints}</td>
                      <td className="px-3 py-3 text-center font-bold text-teal-700">
                        {d.scorePercent !== null ? `${d.scorePercent}%` : '—'}
                      </td>
                      <td className="px-3 py-3">{d.completenessStatus}</td>
                      <td className="px-3 py-3">{d.category}</td>
                      <td className="px-3 py-3 text-center font-bold">
                        {d.priorityRankOrder ? `#${d.priorityRankOrder}` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'capa' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Modul 03 — Tindak Lanjut &amp; CAPA Otomatis
                </h2>
                <p className="text-xs text-slate-500">
                  Status <em>Terverifikasi</em> hanya dapat ditetapkan oleh Verifikator / Super
                  Admin.
                </p>
              </div>
              <select
                value={capaFilterPrio}
                onChange={(e) => setCapaFilterPrio(e.target.value)}
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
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
                    className={`bg-white rounded-2xl border p-4 shadow-sm space-y-2 ${
                      overdue ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[11px] font-bold">
                        {ind.code}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getBadgeClass(
                          c.priorityRank
                        )}`}
                      >
                        {c.priorityLevel}
                      </span>
                      <span className="text-[11px] text-slate-600">SLA: {c.slaLabel}</span>
                      {overdue && (
                        <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                          LEWAT SLA
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-slate-900">{ind.question}</p>
                    {c.actionRequired ? (
                      <>
                        <p className="text-[11px] text-teal-800 bg-teal-50 rounded-lg px-2.5 py-1.5">
                          <strong>Rekomendasi Standar KHAS:</strong> {ind.defaultCorrectiveAction}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2">
                          <input
                            value={entry.actualAction}
                            onChange={(e) =>
                              void handleUpdateCapa(ind, { actualAction: e.target.value })
                            }
                            placeholder="Rencana / Tindakan Aktual"
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                          <input
                            value={entry.pic}
                            onChange={(e) => void handleUpdateCapa(ind, { pic: e.target.value })}
                            placeholder="PIC"
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="date"
                            value={entry.dueDate}
                            onChange={(e) =>
                              void handleUpdateCapa(ind, { dueDate: e.target.value })
                            }
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                          <select
                            value={entry.status}
                            onChange={(e) =>
                              void handleUpdateCapa(ind, { status: e.target.value as CapaStatus })
                            }
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white"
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
                      <p className="text-[11px] text-emerald-700">
                        Sesuai Standar — lakukan pemantauan rutin.
                      </p>
                    )}
                  </div>
                );
              })}
          </div>
        )}

        {tab === 'panduan' && <GuideModule />}

        {tab === 'riwayat' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">Riwayat Assessment (Supabase)</h3>
                <select
                  value={histFilterStatus}
                  onChange={(e) => setHistFilterStatus(e.target.value)}
                  className="text-xs border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold uppercase"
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
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-4 py-3">No. Dokumen</th>
                      <th className="px-4 py-3">Tanggal</th>
                      <th className="px-4 py-3">Asesor</th>
                      <th className="px-4 py-3 text-center">Nilai</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {history
                      .filter((h) => histFilterStatus === 'ALL' || h.status === histFilterStatus)
                      .map((h) => (
                        <tr key={h.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold">{h.document_number}</td>
                          <td className="px-4 py-3">{h.assessment_date}</td>
                          <td className="px-4 py-3">{h.assessor_name}</td>
                          <td className="px-4 py-3 text-center font-bold">
                            {h.final_score !== null ? `${h.final_score}%` : '—'}
                          </td>
                          <td className="px-4 py-3">
  {role === 'verifikator' || role === 'super_admin' ? (
    <select
      value={h.status}
      onChange={(e) =>
        void handleUpdateAssessmentStatus(h.id, e.target.value as AssessmentStatus)
      }
      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold uppercase"
    >
      <option value="draft">DRAFT</option>
      <option value="checked">CHECKED</option>
      <option value="revisi">REVISI</option>
      <option value="final">FINAL</option>
    </select>
  ) : (
    <span className="uppercase text-[11px] font-bold">{h.status}</span>
  )}
</td>

                          <td className="px-4 py-3">{h.result_category || '—'}</td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={async () => {
                                await loadAssessmentDetail(h.id, indicators);
                                setTab('form');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 font-semibold hover:bg-teal-100"
                            >
                              Buka
                            </button>
                          </td>
                        </tr>
                      ))}
                    {history.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                          Belum ada assessment tersimpan di Supabase.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h3 className="text-sm font-bold text-slate-900">Audit Log Aktivitas</h3>
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {auditLogs.map((l) => (
                  <div
                    key={l.id}
                    className="px-5 py-2.5 text-xs flex flex-wrap justify-between gap-2"
                  >
                    <div>
                      <span className="font-bold text-slate-900">{l.actor_name}</span>{' '}
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {l.actor_role}
                      </span>{' '}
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

        {tab === 'master' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Master Standar &amp; Versioning
                  </h2>
                  <p className="text-xs text-slate-500">
                    Khusus <strong>Super Admin</strong> untuk menambah draft versi baru tanpa
                    merusak histori assessment lama.
                  </p>
                </div>
                <button
                  onClick={() => void handleCreateDraftVersion()}
                  disabled={role !== 'super_admin'}
                  className="px-3.5 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-40 inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Buat Draft Versi Baru
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {versions.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 text-xs"
                  >
                    <div className="flex justify-between font-bold text-slate-900 mb-1">
                      <span>{v.version_code}</span>
                      <span className="uppercase text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {v.status}
                      </span>
                    </div>
                    <p className="text-slate-700 mb-1">{v.title}</p>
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
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900">Tambah Lokasi / Kantin Baru</h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    required
                    value={newLoc.code}
                    onChange={(e) => setNewLoc({ ...newLoc, code: e.target.value })}
                    placeholder="Kode (mis. KNT-04)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    value={newLoc.name}
                    onChange={(e) => setNewLoc({ ...newLoc, name: e.target.value })}
                    placeholder="Nama Kantin"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    value={newLoc.manager_name}
                    onChange={(e) => setNewLoc({ ...newLoc, manager_name: e.target.value })}
                    placeholder="Penanggung Jawab"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 text-white text-xs font-semibold px-4 py-2 hover:bg-slate-800"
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
  );
}
