<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import ClimateChart from "./components/ClimateChart.vue";
import DailyTable from "./components/DailyTable.vue";
import PlaceSearch from "./components/PlaceSearch.vue";
import StatePanel from "./components/StatePanel.vue";
import SummaryCards from "./components/SummaryCards.vue";
import { useRecentPlaces } from "./composables/useRecentPlaces";
import { fetchArchive, formatPlace } from "./services/climateApi";
import {
  formatDateBR,
  latestArchiveDate,
  presetRange,
  summarize,
  toCsv,
  validateRange,
  type PresetKey,
} from "./utils/climate";
import type { ClimateArchive, Place } from "./types/climate";

const DEFAULT_PLACE: Place = {
  id: 3448439,
  name: "São Paulo",
  admin1: "São Paulo",
  country: "Brasil",
  countryCode: "BR",
  latitude: -23.5475,
  longitude: -46.63611,
  timezone: "America/Sao_Paulo",
};

const PRESETS: { key: PresetKey; label: string }[] = [
  { key: "7d", label: "7 dias" },
  { key: "30d", label: "30 dias" },
  { key: "90d", label: "90 dias" },
  { key: "year", label: "Ano anterior" },
];

const place = ref<Place>(DEFAULT_PLACE);
const initial = presetRange("30d");
const startDate = ref(initial.start);
const endDate = ref(initial.end);
const maxDate = latestArchiveDate();

const archive = ref<ClimateArchive | null>(null);
const loading = ref(false);
const error = ref("");
const validationError = ref("");
const showTable = ref(false);

const recent = useRecentPlaces();

const summary = computed(() => (archive.value ? summarize(archive.value.records) : null));
const hasData = computed(() => !!archive.value && archive.value.records.length > 0);

let requestId = 0;

async function load() {
  validationError.value = validateRange({ start: startDate.value, end: endDate.value }) ?? "";
  if (validationError.value) return;
  const id = ++requestId;
  loading.value = true;
  error.value = "";
  try {
    const data = await fetchArchive(place.value, startDate.value, endDate.value);
    if (id !== requestId) return;
    archive.value = data;
    recent.remember(place.value);
  } catch (err) {
    if (id !== requestId) return;
    archive.value = null;
    error.value = err instanceof Error ? err.message : "Erro inesperado ao consultar o arquivo climático.";
  } finally {
    if (id === requestId) loading.value = false;
  }
}

function selectPlace(next: Place) {
  place.value = next;
  void load();
}

function applyPreset(key: PresetKey) {
  const range = presetRange(key);
  startDate.value = range.start;
  endDate.value = range.end;
  void load();
}

function downloadCsv() {
  if (!archive.value) return;
  const blob = new Blob([toCsv(archive.value.records)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `clima-${place.value.name.toLowerCase().replace(/\s+/g, "-")}-${archive.value.startDate}-${archive.value.endDate}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

onMounted(() => {
  void load();
});
</script>

<template>
  <div class="app-shell">
    <header class="hero">
      <div class="container hero-inner">
        <div class="brand">
          <span class="brand-mark" aria-hidden="true">🌦️</span>
          <div>
            <p class="eyebrow">Open-Meteo Historical Weather · dados abertos</p>
            <h1>Arquivo Climático</h1>
          </div>
        </div>
        <p class="hero-text">
          Consulte o histórico diário do clima de qualquer cidade do mundo: máximas, mínimas, precipitação,
          vento, médias do período e um gráfico comparativo em SVG.
        </p>
      </div>
    </header>

    <main class="container layout">
      <aside class="panel controls" aria-label="Filtros da consulta">
        <h2>Consulta</h2>
        <PlaceSearch :selected="place" :disabled="loading" @select="selectPlace" />

        <div class="date-grid">
          <div class="field">
            <label for="start-date">Data inicial</label>
            <input id="start-date" v-model="startDate" type="date" min="1940-01-01" :max="maxDate" data-testid="start-date" />
          </div>
          <div class="field">
            <label for="end-date">Data final</label>
            <input id="end-date" v-model="endDate" type="date" min="1940-01-01" :max="maxDate" data-testid="end-date" />
          </div>
        </div>

        <div class="presets" aria-label="Períodos rápidos">
          <button v-for="preset in PRESETS" :key="preset.key" type="button" class="chip" @click="applyPreset(preset.key)">
            {{ preset.label }}
          </button>
        </div>

        <p v-if="validationError" class="inline-error" role="alert" data-testid="validation-error">{{ validationError }}</p>

        <button type="button" class="btn btn-primary full" :disabled="loading" data-testid="load-button" @click="load">
          {{ loading ? "Consultando…" : "Consultar histórico" }}
        </button>

        <div v-if="recent.recent.value.length" class="recent">
          <div class="recent-head">
            <h3>Consultas recentes</h3>
            <button type="button" class="link-btn" @click="recent.clear">Limpar</button>
          </div>
          <ul data-testid="recent-list">
            <li v-for="item in recent.recent.value" :key="item.id">
              <button type="button" class="recent-item" @click="selectPlace(item)">{{ formatPlace(item) }}</button>
            </li>
          </ul>
        </div>
      </aside>

      <section class="results" aria-live="polite">
        <StatePanel v-if="loading" kind="loading" message="Buscando dados históricos na Open-Meteo…" />
        <StatePanel v-else-if="error" kind="error" :message="error" data-testid="error-state" @retry="load" />
        <StatePanel
          v-else-if="!hasData"
          kind="empty"
          message="Nenhum registro climático encontrado para este período."
          data-testid="empty-state"
        />
        <template v-else-if="archive && summary">
          <div class="results-head">
            <div>
              <h2 data-testid="results-title">{{ formatPlace(archive.place) }}</h2>
              <p class="muted small">
                {{ formatDateBR(archive.startDate) }} a {{ formatDateBR(archive.endDate) }} · fuso {{ archive.timezone }}
                <template v-if="archive.elevation !== null"> · {{ archive.elevation }} m de altitude</template>
              </p>
            </div>
            <div class="results-actions">
              <button type="button" class="btn btn-ghost" @click="showTable = !showTable">
                {{ showTable ? "Ocultar tabela" : "Ver tabela diária" }}
              </button>
              <button type="button" class="btn btn-secondary" data-testid="csv-button" @click="downloadCsv">Exportar CSV</button>
            </div>
          </div>
          <SummaryCards :summary="summary" />
          <div class="panel chart-panel">
            <h3>Temperaturas e precipitação por dia</h3>
            <ClimateChart :records="archive.records" />
          </div>
          <div v-if="showTable" class="panel">
            <h3>Registros diários</h3>
            <DailyTable :records="archive.records" />
          </div>
        </template>
      </section>
    </main>

    <footer class="footer">
      <div class="container">
        Dados históricos do
        <a href="https://open-meteo.com/en/docs/historical-weather-api" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
        (ERA5/ERA5-Land), sob licença CC BY 4.0. Valores de reanálise, não substituem medições oficiais.
      </div>
    </footer>
  </div>
</template>
