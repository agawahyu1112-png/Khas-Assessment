import assert from 'node:assert/strict';
import { calculateIndicator, getCategoryFromPercent } from './khas-scoring';

// Test unassessed is NOT 0
const un = calculateIndicator(3, null);
assert.equal(un.earnedPoints, null);
assert.equal(un.priorityLevel, 'Belum Dinilai');

// Test Score 0 Weight 3 -> Prioritas 1 - Kritis (7 hari)
const p1 = calculateIndicator(3, 0);
assert.equal(p1.earnedPoints, 0);
assert.equal(p1.gapPoints, 3);
assert.equal(p1.priorityLevel, 'Prioritas 1 - Kritis');
assert.equal(p1.slaDays, 7);

// Test Score 1 Weight 3 -> Prioritas 2 - Tinggi (14 hari)
const p2a = calculateIndicator(3, 1);
assert.equal(p2a.earnedPoints, 1.5);
assert.equal(p2a.gapPoints, 1.5);
assert.equal(p2a.priorityLevel, 'Prioritas 2 - Tinggi');

// Test Score 0 Weight 2 -> Prioritas 2 - Tinggi (14 hari)
const p2b = calculateIndicator(2, 0);
assert.equal(p2b.priorityLevel, 'Prioritas 2 - Tinggi');

// Test Score 1 Weight 2 -> Prioritas 3 - Sedang (30 hari)
const p3a = calculateIndicator(2, 1);
assert.equal(p3a.priorityLevel, 'Prioritas 3 - Sedang');

// Test Score 1 Weight 1 -> Prioritas 4 - Rendah (60 hari)
const p4 = calculateIndicator(1, 1);
assert.equal(p4.earnedPoints, 0.5);
assert.equal(p4.priorityLevel, 'Prioritas 4 - Rendah');
assert.equal(p4.slaDays, 60);

// Test Score 2 -> Sesuai Standar
const ok = calculateIndicator(3, 2);
assert.equal(ok.earnedPoints, 3);
assert.equal(ok.gapPoints, 0);
assert.equal(ok.defaultCapaStatus, 'Terverifikasi');

// Test Category thresholds
assert.equal(getCategoryFromPercent(90).category, 'Sangat Baik');
assert.equal(getCategoryFromPercent(89.99).category, 'Baik');
assert.equal(getCategoryFromPercent(75).category, 'Baik');
assert.equal(getCategoryFromPercent(60).category, 'Perlu Peningkatan');
assert.equal(getCategoryFromPercent(59.99).category, 'Prioritas Pembinaan');

console.log('All KHAS scoring tests passed!');
