export interface Place {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface DailyRecord {
  date: string;
  tempMax: number | null;
  tempMin: number | null;
  precipitation: number | null;
  windMax: number | null;
}

export interface ClimateArchive {
  place: Place;
  startDate: string;
  endDate: string;
  timezone: string;
  elevation: number | null;
  records: DailyRecord[];
}

export interface PeriodSummary {
  days: number;
  avgMax: number | null;
  avgMin: number | null;
  avgMean: number | null;
  totalPrecipitation: number;
  rainyDays: number;
  hottest: DailyRecord | null;
  coldest: DailyRecord | null;
  wettest: DailyRecord | null;
  maxWind: number | null;
}

export interface DateRange {
  start: string;
  end: string;
}
