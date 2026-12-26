import { afterEach, describe, expect, it, vi } from "vitest";
import type { Place } from "../types/climate";
import { ApiError, buildArchiveUrl, buildGeocodingUrl, fetchArchive, formatPlace, mapDaily, searchPlaces } from "./climateApi";

const place: Place = { id: 1, name: "Curitiba", admin1: "Paraná", country: "Brasil", latitude: -25.43, longitude: -49.27, timezone: "America/Sao_Paulo" };

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("URLs", () => {
  it("monta a URL de geocodificação em português", () => {
    const url = new URL(buildGeocodingUrl(" São Paulo "));
    expect(url.origin + url.pathname).toBe("https://geocoding-api.open-meteo.com/v1/search");
    expect(url.searchParams.get("name")).toBe("São Paulo");
    expect(url.searchParams.get("language")).toBe("pt");
  });

  it("monta a URL do arquivo com variáveis diárias", () => {
    const url = new URL(buildArchiveUrl(place, "2024-01-01", "2024-01-31"));
    expect(url.origin + url.pathname).toBe("https://archive-api.open-meteo.com/v1/archive");
    expect(url.searchParams.get("latitude")).toBe("-25.43");
    expect(url.searchParams.get("start_date")).toBe("2024-01-01");
    expect(url.searchParams.get("daily")).toContain("precipitation_sum");
    expect(url.searchParams.get("timezone")).toBe("America/Sao_Paulo");
  });
});

describe("searchPlaces", () => {
  it("mapeia resultados da geocodificação", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ results: [{ id: 9, name: "Curitiba", admin1: "Paraná", country: "Brasil", country_code: "BR", latitude: -25.4, longitude: -49.2 }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const places = await searchPlaces("Curitiba");
    expect(places).toHaveLength(1);
    expect(places[0].countryCode).toBe("BR");
    expect(formatPlace(places[0])).toBe("Curitiba, Paraná, Brasil");
  });

  it("retorna lista vazia quando não há resultados", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ generationtime_ms: 1 })));
    expect(await searchPlaces("xyzxyz")).toEqual([]);
  });

  it("não consulta a API com menos de 2 letras", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await searchPlaces("a")).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lança ApiError com o motivo informado pela API", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: true, reason: "invalid" }, 400)));
    await expect(searchPlaces("Curitiba")).rejects.toThrow(/invalid/);
  });

  it("traduz falha de rede", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(searchPlaces("Curitiba")).rejects.toBeInstanceOf(ApiError);
  });
});

describe("fetchArchive", () => {
  const raw = {
    timezone: "America/Sao_Paulo",
    elevation: 924,
    daily: {
      time: ["2024-01-01", "2024-01-02"],
      temperature_2m_max: [27.3, null],
      temperature_2m_min: [17.5, 18],
      precipitation_sum: [0.3, 2.5],
      wind_speed_10m_max: [21, 19.7],
    },
  };

  it("mapeia séries diárias preservando nulos", () => {
    const daily = mapDaily(raw);
    expect(daily).toHaveLength(2);
    expect(daily[1].tempMax).toBeNull();
    expect(daily[0].precipitation).toBe(0.3);
    expect(mapDaily({})).toEqual([]);
  });

  it("retorna o arquivo climático completo", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(raw)));
    const archive = await fetchArchive(place, "2024-01-01", "2024-01-02");
    expect(archive.records).toHaveLength(2);
    expect(archive.elevation).toBe(924);
    expect(archive.place.name).toBe("Curitiba");
  });

  it("lança erro em resposta HTTP 500", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({}, 500)));
    await expect(fetchArchive(place, "2024-01-01", "2024-01-02")).rejects.toThrow(/500/);
  });
});
