import type { WeightUnit } from '@/types/ironlog';

const KG_TO_LB = 2.2046226218;

export function convertFromKg(weightKg: number, unit: WeightUnit): number {
  if (unit === 'kg') return Math.round(weightKg * 100) / 100;
  return Math.round(weightKg * KG_TO_LB * 10) / 10;
}

export function convertToKg(weightValue: number, unit: WeightUnit): number {
  if (unit === 'kg') return Math.round(weightValue * 100) / 100;
  return Math.round((weightValue / KG_TO_LB) * 100) / 100;
}

export function unitLabel(unit: WeightUnit): string {
  return unit === 'kg' ? 'کیلو' : 'پوند';
}

export function unitShortLabel(unit: WeightUnit): string {
  return unit === 'kg' ? 'kg' : 'lb';
}

/**
 * Epley 1RM formula: 1RM = weight * (1 + reps / 30)
 */
export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export function calculateBMI(weightKg: number, heightCm: number): {
  bmi: number;
  categoryFa: string;
} {
  if (!weightKg || !heightCm || heightCm < 80) {
    return { bmi: 0, categoryFa: 'نامشخص' };
  }
  const hM = heightCm / 100;
  const bmi = Math.round((weightKg / (hM * hM)) * 10) / 10;
  let categoryFa = 'نرمال';
  if (bmi < 18.5) categoryFa = 'کمبود وزن';
  else if (bmi < 25) categoryFa = 'وزن متناسب';
  else if (bmi < 30) categoryFa = 'اضافه‌وزن / حجم';
  else categoryFa = 'بالا';
  return { bmi, categoryFa };
}

export interface PlateBreakdown {
  perSide: { plate: number; count: number; color: string }[];
  loadedTotal: number;
  remainder: number;
  isExact: boolean;
}

const KG_PLATES: { weight: number; color: string }[] = [
  { weight: 25, color: '#EF4444' },
  { weight: 20, color: '#3B82F6' },
  { weight: 15, color: '#EAB308' },
  { weight: 10, color: '#22C55E' },
  { weight: 5, color: '#F8FAFC' },
  { weight: 2.5, color: '#64748B' },
  { weight: 1.25, color: '#94A3B8' },
];

const LB_PLATES: { weight: number; color: string }[] = [
  { weight: 45, color: '#3B82F6' },
  { weight: 35, color: '#EAB308' },
  { weight: 25, color: '#22C55E' },
  { weight: 10, color: '#F8FAFC' },
  { weight: 5, color: '#EF4444' },
  { weight: 2.5, color: '#94A3B8' },
];

export function calculateBarbellPlates(
  targetWeight: number,
  barWeight: number,
  unit: WeightUnit
): PlateBreakdown {
  if (targetWeight <= barWeight) {
    return {
      perSide: [],
      loadedTotal: barWeight,
      remainder: Math.max(0, targetWeight - barWeight),
      isExact: targetWeight === barWeight,
    };
  }

  let remainingPerSide = (targetWeight - barWeight) / 2;
  const palette = unit === 'kg' ? KG_PLATES : LB_PLATES;
  const perSide: { plate: number; count: number; color: string }[] = [];

  for (const p of palette) {
    const count = Math.floor((remainingPerSide + 0.0001) / p.weight);
    if (count > 0) {
      perSide.push({ plate: p.weight, count, color: p.color });
      remainingPerSide = Math.round((remainingPerSide - count * p.weight) * 1000) / 1000;
    }
  }

  const sideSum = perSide.reduce((acc, item) => acc + item.plate * item.count, 0);
  const loadedTotal = Math.round((barWeight + sideSum * 2) * 100) / 100;
  const remainder = Math.round((targetWeight - loadedTotal) * 100) / 100;

  return {
    perSide,
    loadedTotal,
    remainder,
    isExact: Math.abs(remainder) < 0.1,
  };
}
