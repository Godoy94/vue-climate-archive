import { describe, expect, it } from "vitest";
import type { DailyRecord } from "../types/climate";
import {
  addDays,
  daysBetween,
  formatDateBR,
  latestArchiveDate,
  lineSegments,
  pointsToPath,
  precipitationMax,
  presetRange,
  summarize,
  temperatureScale,
  tickIndexes,
  toCsv,
  validateRange,
} from "./climate";

const records: DailyRecord[] = [
  { date: "2024-01-01", tempMax: 30, tempMin: 20, precipitation: 0, windMax: 10 },
  { date: "2024-01-02", tempMax: 25, tempMin: 15, precipitation: 12.5, windMax: 22 },
  { date: "2024-01-03", tempMax: 28, tempMin: 12, precipitation: 0.4, windMax: 18 },
];

const today = new Date(2026, 11, 26);

describe("datas", () => {
  it("soma dias atravessando meses", () => {
    expect(addDays("2024-01-31", 1)).toBe("2024-02-01");
    expect(addDays("2024-03-01", -1)).toBe("2024-02-29");
  });

  it("conta dias inclusivos do intervalo", () => {
    expect(daysBetween("2024-01-01", "2024-01-01")).toBe(1);
    expect(daysBetween("2024-01-01", "2024-01-31")).toBe(31);
  });

  it("calcula a última data disponível com atraso do arquivo", () => {
    expect(latestArchiveDate(today)).toBe("2026-12-20");
  });

  it("gera períodos rápidos", () => {
    expect(presetRange("7d", today)).toEqual({ start: "2026-12-14", end: "2026-12-20" });
    expect(presetRange("30d", today)).toEqual({ start: "2026-11-21", end: "2026-12-20" });
    expect(presetRange("year", today)).toEqual({ start: "2025-01-01", end: "2025-12-31" });
  });

  it("formata datas no padrão brasileiro", () => {
    expect(formatDateBR("2024-02-09")).toBe("09/02/2024");
  });
});

describe("validateRange", () => {
  it("aceita um intervalo válido", () => {
    expect(validateRange({ start: "2024-01-01", end: "2024-01-31" }, today)).toBeNull();
  });

  it("rejeita datas inválidas", () => {
    expect(validateRange({ start: "2024-02-30", end: "2024-03-01" }, today)).toMatch(/válidas/);
    expect(validateRange({ start: "", end: "2024-03-01" }, today)).toMatch(/válidas/);
  });

  it("rejeita início depois do fim", () => {
    expect(validateRange({ start: "2024-03-02", end: "2024-03-01" }, today)).toMatch(/anterior/);
  });

  it("rejeita datas antes de 1940 e datas recentes demais", () => {
    expect(validateRange({ start: "1939-12-31", end: "1940-01-05" }, today)).toMatch(/1940/);
    expect(validateRange({ start: "2026-12-01", end: "2026-12-25" }, today)).toMatch(/atraso/);
  });

  it("limita o intervalo a 366 dias", () => {
    expect(validateRange({ start: "2023-01-01", end: "2024-06-01" }, today)).toMatch(/366/);
  });
});

describe("summarize", () => {
  it("calcula médias, chuva e extremos", () => {
    const s = summarize(records);
    expect(s.days).toBe(3);
    expect(s.avgMax).toBeCloseTo(27.666, 2);
    expect(s.avgMin).toBeCloseTo(15.666, 2);
    expect(s.avgMean).toBeCloseTo(21.666, 2);
    expect(s.totalPrecipitation).toBeCloseTo(12.9);
    expect(s.rainyDays).toBe(1);
    expect(s.hottest?.date).toBe("2024-01-01");
    expect(s.coldest?.date).toBe("2024-01-03");
    expect(s.wettest?.date).toBe("2024-01-02");
    expect(s.maxWind).toBe(22);
  });

  it("lida com lista vazia e valores nulos", () => {
    const s = summarize([{ date: "2024-01-01", tempMax: null, tempMin: null, precipitation: null, windMax: null }]);
    expect(s.avgMax).toBeNull();
    expect(s.hottest).toBeNull();
    expect(s.maxWind).toBeNull();
    expect(summarize([]).days).toBe(0);
  });
});

describe("gráfico", () => {
  it("cria escala de temperatura em múltiplos de 5", () => {
    const scale = temperatureScale(records);
    expect(scale.min).toBe(10);
    expect(scale.max).toBe(30);
    expect(scale.ticks).toHaveLength(5);
  });

  it("usa escala padrão sem dados", () => {
    expect(temperatureScale([]).max).toBe(10);
  });

  it("arredonda o máximo de precipitação", () => {
    expect(precipitationMax(records)).toBe(15);
    expect(precipitationMax([])).toBe(5);
  });

  it("quebra a linha em valores nulos", () => {
    const pad = { top: 0, bottom: 0, left: 0, right: 0 };
    const segments = lineSegments([10, 20, null, 30], { min: 0, max: 40, ticks: [] }, 300, 100, pad);
    expect(segments).toHaveLength(2);
    expect(segments[0]).toHaveLength(2);
    expect(segments[0][0]).toEqual({ x: 0, y: 75 });
    expect(pointsToPath(segments[0])).toBe("M0 75 L100 50");
  });

  it("distribui marcações do eixo X", () => {
    expect(tickIndexes(4)).toEqual([0, 1, 2, 3]);
    const ticks = tickIndexes(31, 6);
    expect(ticks[0]).toBe(0);
    expect(ticks.at(-1)).toBe(30);
    expect(tickIndexes(0)).toEqual([]);
  });
});

describe("toCsv", () => {
  it("gera CSV com separador ponto e vírgula e vírgula decimal", () => {
    const csv = toCsv(records);
    const lines = csv.split("\n");
    expect(lines[0]).toBe("data;temp_max_c;temp_min_c;precipitacao_mm;vento_max_kmh");
    expect(lines[2]).toBe("02/01/2024;25;15;12,5;22");
  });
});
