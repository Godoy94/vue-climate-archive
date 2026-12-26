import type { ClimateArchive, DailyRecord, Place } from "../types/climate";

export const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
export const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive";

export const DAILY_VARIABLES = [
  "temperature_2m_max",
  "temperature_2m_min",
  "precipitation_sum",
  "wind_speed_10m_max",
] as const;

export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RawPlace {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  country_code?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

interface RawArchive {
  timezone?: string;
  elevation?: number;
  reason?: string;
  daily?: {
    time?: string[];
    temperature_2m_max?: (number | null)[];
    temperature_2m_min?: (number | null)[];
    precipitation_sum?: (number | null)[];
    wind_speed_10m_max?: (number | null)[];
  };
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError("Sem conexão com o serviço. Verifique sua internet e tente novamente.");
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) {
    const reason = (body as { reason?: string } | null)?.reason;
    throw new ApiError(reason ? `A API recusou a consulta: ${reason}` : `Erro ${response.status} ao consultar a API.`, response.status);
  }
  return body as T;
}

export function buildGeocodingUrl(name: string, count = 6): string {
  const params = new URLSearchParams({
    name: name.trim(),
    count: String(count),
    language: "pt",
    format: "json",
  });
  return `${GEOCODING_URL}?${params.toString()}`;
}

export function buildArchiveUrl(place: Place, startDate: string, endDate: string): string {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    start_date: startDate,
    end_date: endDate,
    daily: DAILY_VARIABLES.join(","),
    timezone: place.timezone || "auto",
  });
  return `${ARCHIVE_URL}?${params.toString()}`;
}

export function mapPlace(raw: RawPlace): Place {
  return {
    id: raw.id,
    name: raw.name,
    admin1: raw.admin1,
    country: raw.country,
    countryCode: raw.country_code,
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone: raw.timezone,
  };
}

export function formatPlace(place: Place): string {
  return [place.name, place.admin1, place.country].filter(Boolean).join(", ");
}

export async function searchPlaces(name: string, signal?: AbortSignal): Promise<Place[]> {
  if (name.trim().length < 2) return [];
  const data = await getJson<{ results?: RawPlace[] }>(buildGeocodingUrl(name), signal);
  return (data?.results ?? []).map(mapPlace);
}

function valueAt(list: (number | null)[] | undefined, index: number): number | null {
  const value = list?.[index];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function mapDaily(raw: RawArchive): DailyRecord[] {
  const time = raw.daily?.time ?? [];
  return time.map((date, i) => ({
    date,
    tempMax: valueAt(raw.daily?.temperature_2m_max, i),
    tempMin: valueAt(raw.daily?.temperature_2m_min, i),
    precipitation: valueAt(raw.daily?.precipitation_sum, i),
    windMax: valueAt(raw.daily?.wind_speed_10m_max, i),
  }));
}

export async function fetchArchive(
  place: Place,
  startDate: string,
  endDate: string,
  signal?: AbortSignal,
): Promise<ClimateArchive> {
  const raw = await getJson<RawArchive>(buildArchiveUrl(place, startDate, endDate), signal);
  return {
    place,
    startDate,
    endDate,
    timezone: raw?.timezone ?? place.timezone ?? "UTC",
    elevation: typeof raw?.elevation === "number" ? raw.elevation : null,
    records: mapDaily(raw ?? {}),
  };
}
