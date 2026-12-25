// ============================================================================
// PURE CALCULATION ENGINE — SISTEM SELF-ASSESSMENT KHAS
// Tidak memiliki dependensi side-effect sehingga sangat mudah diuji (unit test)
// ============================================================================

export type ScoreValue = 0 | 1 | 2 | null;
export type UserRole = 'super_admin' | 'asesor' | 'verifikator';
export type CapaStatus = 'Belum dimulai' | 'Dalam proses' | 'Selesai' | 'Terverifikasi';

export interface DimensionDef {
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
  name: string;
  indicatorCount: number;
  totalWeight: number;
}

export interface IndicatorDef {
  code: string;
  dimensionCode: DimensionDef['code'];
  question: string;
  fulfillmentCriteria: string;
  fixedWeight: 1 | 2 | 3;
  verificationMethod: string;
  defaultCorrectiveAction: string;
}

export interface IndicatorCalcResult {
  score: ScoreValue;
  scoreLabel: string;
  earnedPoints: number | null;
  gapPoints: number | null;
  priorityLevel: string;
  priorityRank: 1 | 2 | 3 | 4 | 5 | 0; // 0 = Belum Dinilai
  slaLabel: string;
  slaDays: number | null;
  actionRequired: boolean;
  defaultCapaStatus: CapaStatus | null;
}

export interface DimensionSummary {
  code: DimensionDef['code'];
  name: string;
  indicatorCount: number;
  assessedCount: number;
  totalWeight: number;
  earnedPoints: number;
  gapPoints: number;
  scorePercent: number | null; // Ditahan sampai seluruh indikator dimensi terisi
  completenessStatus: string;
  category: string;
  priorityRankOrder: number | null; // 1 = terendah (prioritas pembinaan utama)
}

export interface KhasSummary {
  assessedCount: number;
  totalIndicators: number;
  finalStatus: 'FINAL' | 'BELUM FINAL';
  finalScorePercent: number | null; // Rata-rata setara 8 dimensi
  resultCategory: string;
  resultRecommendation: string;
  dimensions: DimensionSummary[];
  scoreDistribution: {
    score2: number;
    score1: number;
    score0: number;
    unassessed: number;
  };
  priorityCounts: {
    p1: number;
    p2: number;
    p3: number;
    p4: number;
    compliant: number;
    unassessed: number;
  };
}

export const SCORE_LABELS: Record<0 | 1 | 2, string> = {
  0: '0 - Tidak ada',
  1: '1 - Sudah ada, tapi tidak semua',
  2: '2 - Sudah ada lengkap',
};

export function getCategoryFromPercent(percent: number | null): {
  category: string;
  recommendation: string;
} {
  if (percent === null) {
    return {
      category: 'Menunggu Kelengkapan',
      recommendation: 'Lengkapi seluruh indikator pada dimensi/formulir.',
    };
  }
  if (percent >= 90) {
    return {
      category: 'Sangat Baik',
      recommendation: 'Pertahankan & audit berkala',
    };
  }
  if (percent >= 75) {
    return {
      category: 'Baik',
      recommendation: 'Perbaiki temuan minor',
    };
  }
  if (percent >= 60) {
    return {
      category: 'Perlu Peningkatan',
      recommendation: 'Susun rencana perbaikan terstruktur',
    };
  }
  return {
    category: 'Prioritas Pembinaan',
    recommendation: 'Pendampingan intensif & perbaikan segera',
  };
}

export function calculateIndicator(
  fixedWeight: 1 | 2 | 3,
  score: ScoreValue
): IndicatorCalcResult {
  if (score === null || score === undefined) {
    return {
      score: null,
      scoreLabel: 'Belum Dinilai',
      earnedPoints: null,
      gapPoints: null,
      priorityLevel: 'Belum Dinilai',
      priorityRank: 0,
      slaLabel: '-',
      slaDays: null,
      actionRequired: false,
      defaultCapaStatus: null,
    };
  }

  const earnedPoints = (fixedWeight * score) / 2;
  const gapPoints = fixedWeight - earnedPoints;

  if (score === 2) {
    return {
      score,
      scoreLabel: SCORE_LABELS[2],
      earnedPoints,
      gapPoints,
      priorityLevel: 'Sesuai Standar / Monitor Rutin',
      priorityRank: 5,
      slaLabel: 'Berkala / Rutin',
      slaDays: null,
      actionRequired: false,
      defaultCapaStatus: 'Terverifikasi',
    };
  }

  if (score === 0 && fixedWeight === 3) {
    return {
      score,
      scoreLabel: SCORE_LABELS[0],
      earnedPoints,
      gapPoints,
      priorityLevel: 'Prioritas 1 - Kritis',
      priorityRank: 1,
      slaLabel: 'Segera (Maks. 7 Hari)',
      slaDays: 7,
      actionRequired: true,
      defaultCapaStatus: 'Belum dimulai',
    };
  }

  if ((score === 0 && fixedWeight === 2) || (score === 1 && fixedWeight === 3)) {
    return {
      score,
      scoreLabel: SCORE_LABELS[score],
      earnedPoints,
      gapPoints,
      priorityLevel: 'Prioritas 2 - Tinggi',
      priorityRank: 2,
      slaLabel: 'Jangka Pendek (Maks. 14 Hari)',
      slaDays: 14,
      actionRequired: true,
      defaultCapaStatus: 'Belum dimulai',
    };
  }

  if ((score === 0 && fixedWeight === 1) || (score === 1 && fixedWeight === 2)) {
    return {
      score,
      scoreLabel: SCORE_LABELS[score],
      earnedPoints,
      gapPoints,
      priorityLevel: 'Prioritas 3 - Sedang',
      priorityRank: 3,
      slaLabel: 'Jangka Menengah (Maks. 30 Hari)',
      slaDays: 30,
      actionRequired: true,
      defaultCapaStatus: 'Belum dimulai',
    };
  }

  // score === 1 && fixedWeight === 1
  return {
    score,
    scoreLabel: SCORE_LABELS[1],
    earnedPoints,
    gapPoints,
    priorityLevel: 'Prioritas 4 - Rendah',
    priorityRank: 4,
    slaLabel: 'Jangka Panjang (Maks. 60 Hari)',
    slaDays: 60,
    actionRequired: true,
    defaultCapaStatus: 'Belum dimulai',
  };
}

export function calculateKhasSummary(
  dimensions: DimensionDef[],
  indicators: IndicatorDef[],
  scores: Record<string, ScoreValue>
): KhasSummary {
  const scoreDistribution = { score2: 0, score1: 0, score0: 0, unassessed: 0 };
  const priorityCounts = { p1: 0, p2: 0, p3: 0, p4: 0, compliant: 0, unassessed: 0 };

  const dimSummaries: DimensionSummary[] = dimensions.map((dim) => {
    const dimInds = indicators.filter((i) => i.dimensionCode === dim.code);
    let assessedCount = 0;
    let earnedPoints = 0;
    let gapPoints = 0;

    for (const ind of dimInds) {
      const s = scores[ind.code] ?? null;
      const calc = calculateIndicator(ind.fixedWeight, s);

      if (s === null) {
        scoreDistribution.unassessed++;
        priorityCounts.unassessed++;
      } else {
        assessedCount++;
        earnedPoints += calc.earnedPoints ?? 0;
        gapPoints += calc.gapPoints ?? 0;
        if (s === 2) scoreDistribution.score2++;
        if (s === 1) scoreDistribution.score1++;
        if (s === 0) scoreDistribution.score0++;

        if (calc.priorityRank === 1) priorityCounts.p1++;
        else if (calc.priorityRank === 2) priorityCounts.p2++;
        else if (calc.priorityRank === 3) priorityCounts.p3++;
        else if (calc.priorityRank === 4) priorityCounts.p4++;
        else if (calc.priorityRank === 5) priorityCounts.compliant++;
      }
    }

    const isComplete = assessedCount === dimInds.length && dimInds.length > 0;
    const scorePercent = isComplete
      ? Number(((earnedPoints / dim.totalWeight) * 100).toFixed(2))
      : null;

    const { category } = getCategoryFromPercent(scorePercent);

    return {
      code: dim.code,
      name: dim.name,
      indicatorCount: dimInds.length,
      assessedCount,
      totalWeight: dim.totalWeight,
      earnedPoints: Number(earnedPoints.toFixed(2)),
      gapPoints: Number(gapPoints.toFixed(2)),
      scorePercent,
      completenessStatus: isComplete
        ? 'Lengkap'
        : `Belum lengkap (${assessedCount}/${dimInds.length})`,
      category,
      priorityRankOrder: null,
    };
  });

  // Ranking prioritas pembinaan dimensi (nilai terendah ke tertinggi)
  const completedDims = dimSummaries
    .filter((d) => d.scorePercent !== null)
    .sort((a, b) => (a.scorePercent as number) - (b.scorePercent as number));

  completedDims.forEach((d, idx) => {
    const target = dimSummaries.find((x) => x.code === d.code);
    if (target) target.priorityRankOrder = idx + 1;
  });

  const totalIndicators = indicators.length;
  const assessedCount = totalIndicators - scoreDistribution.unassessed;
  const isFinal = assessedCount === totalIndicators && totalIndicators > 0;

  // Nilai Akhir KHAS = rata-rata setara 8 dimensi
  const finalScorePercent =
    isFinal && dimSummaries.every((d) => d.scorePercent !== null)
      ? Number(
          (
            dimSummaries.reduce((acc, d) => acc + (d.scorePercent as number), 0) /
            dimensions.length
          ).toFixed(2)
        )
      : null;

  const { category: resultCategory, recommendation: resultRecommendation } =
    getCategoryFromPercent(finalScorePercent);

  return {
    assessedCount,
    totalIndicators,
    finalStatus: isFinal ? 'FINAL' : 'BELUM FINAL',
    finalScorePercent,
    resultCategory,
    resultRecommendation,
    dimensions: dimSummaries,
    scoreDistribution,
    priorityCounts,
  };
}

export function isCapaOverdue(
  dueDateIso: string | null | undefined,
  status: CapaStatus,
  todayIso: string = new Date().toISOString().slice(0, 10)
): boolean {
  if (!dueDateIso) return false;
  if (status === 'Selesai' || status === 'Terverifikasi') return false;
  return dueDateIso < todayIso;
}

export function calculateDueDateFromSla(
  assessmentDateIso: string,
  slaDays: number | null
): string | null {
  if (!slaDays) return null;
  const d = new Date(assessmentDateIso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + slaDays);
  return d.toISOString().slice(0, 10);
}
