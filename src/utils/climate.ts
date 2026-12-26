import type { DailyRecord, DateRange, PeriodSummary } from "../types/climate";

export const ARCHIVE_MIN_DATE = "1940-01-01";
export const MAX_RANGE_DAYS = 366;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(value: string): Date | null {
  if (!ISO_DATE.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return date;
}

export function addDays(value: string, days: number): string {
  const date = parseIsoDate(value);
  if (!date) return value;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(start: string, end: string): number {
  const a = parseIsoDate(start);
  const b = parseIsoDate(end);
  if (!a || !b) return Number.NaN;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1;
}

/** Último dia com dados consolidados no arquivo (cerca de 5 dias de atraso). */
export function latestArchiveDate(today = new Date()): string {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  d.setDate(d.getDate() - 6);
  return toIsoDate(d);
}

export function validateRange(range: DateRange, today = new Date()): string | null {
  if (!parseIsoDate(range.start) || !parseIsoDate(range.end)) return "Informe datas válidas de início e fim.";
  if (range.start < ARCHIVE_MIN_DATE) return "O arquivo histórico começa em 01/01/1940.";
  if (range.start > range.end) return "A data inicial deve ser anterior ou igual à data final.";
  if (range.end > latestArchiveDate(today)) return "O arquivo histórico tem alguns dias de atraso; escolha uma data final mais antiga.";
  if (daysBetween(range.start, range.end) > MAX_RANGE_DAYS) return `Escolha um intervalo de até ${MAX_RANGE_DAYS} dias.`;
  return null;
}

export type PresetKey = "7d" | "30d" | "90d" | "year";

export function presetRange(key: PresetKey, today = new Date()): DateRange {
  const end = latestArchiveDate(today);
  if (key === "year") {
    const year = Number(end.slice(0, 4)) - 1;
    return { start: `${year}-01-01`, end: `${year}-12-31` };
  }
  const days = key === "7d" ? 7 : key === "30d" ? 30 : 90;
  return { start: addDays(end, -(days - 1)), end };
}

function numbers(values: (number | null)[]): number[] {
  return values.filter((v): v is number => typeof v === "number");
}

export function average(values: (number | null)[]): number | null {
  const list = numbers(values);
  if (list.length === 0) return null;
  return list.reduce((sum, v) => sum + v, 0) / list.length;
}

export function summarize(records: DailyRecord[]): PeriodSummary {
  const avgMax = average(records.map((r) => r.tempMax));
  const avgMin = average(records.map((r) => r.tempMin));
  const means = records.map((r) => (r.tempMax !== null && r.tempMin !== null ? (r.tempMax + r.tempMin) / 2 : null));
  const withMax = records.filter((r) => r.tempMax !== null);
  const withMin = records.filter((r) => r.tempMin !== null);
  const withRain = records.filter((r) => r.precipitation !== null);
  const winds = numbers(records.map((r) => r.windMax));
  return {
    days: records.length,
    avgMax,
    avgMin,
    avgMean: average(means),
    totalPrecipitation: withRain.reduce((sum, r) => sum + (r.precipitation ?? 0), 0),
    rainyDays: withRain.filter((r) => (r.precipitation ?? 0) >= 1).length,
    hottest: withMax.reduce<DailyRecord | null>((best, r) => (!best || (r.tempMax ?? -Infinity) > (best.tempMax ?? -Infinity) ? r : best), null),
    coldest: withMin.reduce<DailyRecord | null>((best, r) => (!best || (r.tempMin ?? Infinity) < (best.tempMin ?? Infinity) ? r : best), null),
    wettest: withRain.reduce<DailyRecord | null>((best, r) => (!best || (r.precipitation ?? 0) > (best.precipitation ?? 0) ? r : best), null),
    maxWind: winds.length ? Math.max(...winds) : null,
  };
}

export function formatNumber(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatTemp(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : `${formatNumber(value)} °C`;
}

export function formatDateBR(value: string): string {
  const date = parseIsoDate(value);
  if (!date) return value;
  return `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}`;
}

export function formatShortDate(value: string): string {
  return `${value.slice(8, 10)}/${value.slice(5, 7)}`;
}

export function toCsv(records: DailyRecord[]): string {
  const header = "data;temp_max_c;temp_min_c;precipitacao_mm;vento_max_kmh";
  const rows = records.map((r) =>
    [formatDateBR(r.date), r.tempMax, r.tempMin, r.precipitation, r.windMax]
      .map((v) => (v === null ? "" : typeof v === "number" ? String(v).replace(".", ",") : v))
      .join(";"),
  );
  return [header, ...rows].join("\n");
}

export interface ChartPoint {
  x: number;
  y: number;
}

export interface ChartScale {
  min: number;
  max: number;
  ticks: number[];
}

export function temperatureScale(records: DailyRecord[]): ChartScale {
  const values = numbers(records.flatMap((r) => [r.tempMax, r.tempMin]));
  if (values.length === 0) return { min: 0, max: 10, ticks: [0, 5, 10] };
  let min = Math.floor(Math.min(...values) / 5) * 5;
  let max = Math.ceil(Math.max(...values) / 5) * 5;
  if (min === max) {
    min -= 5;
    max += 5;
  }
  const step = (max - min) / 4;
  const ticks = [0, 1, 2, 3, 4].map((i) => Math.round((min + step * i) * 10) / 10);
  return { min, max, ticks };
}

export function precipitationMax(records: DailyRecord[]): number {
  const max = Math.max(0, ...numbers(records.map((r) => r.precipitation)));
  if (max <= 0) return 5;
  return Math.ceil(max / 5) * 5;
}

/** Converte uma série em pontos SVG; valores nulos quebram a linha (retorna segmentos). */
export function lineSegments(
  values: (number | null)[],
  scale: ChartScale,
  width: number,
  height: number,
  padding: { top: number; bottom: number; left: number; right: number },
): ChartPoint[][] {
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;
  const n = values.length;
  const segments: ChartPoint[][] = [];
  let current: ChartPoint[] = [];
  values.forEach((value, i) => {
    if (value === null) {
      if (current.length) segments.push(current);
      current = [];
      return;
    }
    const x = padding.left + (n <= 1 ? innerW / 2 : (innerW * i) / (n - 1));
    const ratio = (value - scale.min) / (scale.max - scale.min || 1);
    const y = padding.top + innerH * (1 - ratio);
    current.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  });
  if (current.length) segments.push(current);
  return segments;
}

export function pointsToPath(points: ChartPoint[]): string {
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");
}

export function tickIndexes(length: number, maxTicks = 6): number[] {
  if (length <= 0) return [];
  if (length <= maxTicks) return Array.from({ length }, (_, i) => i);
  const step = (length - 1) / (maxTicks - 1);
  return Array.from({ length: maxTicks }, (_, i) => Math.round(i * step));
}
