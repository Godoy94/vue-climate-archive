<script setup lang="ts">
import { formatDateBR, formatNumber, formatTemp } from "../utils/climate";
import type { PeriodSummary } from "../types/climate";

defineProps<{ summary: PeriodSummary }>();
</script>

<template>
  <div class="summary-grid" data-testid="summary-cards">
    <article class="stat stat-hot">
      <span class="stat-label">Média das máximas</span>
      <strong class="stat-value">{{ formatTemp(summary.avgMax) }}</strong>
      <span v-if="summary.hottest" class="stat-note">
        Pico {{ formatTemp(summary.hottest.tempMax) }} em {{ formatDateBR(summary.hottest.date) }}
      </span>
    </article>
    <article class="stat stat-cold">
      <span class="stat-label">Média das mínimas</span>
      <strong class="stat-value">{{ formatTemp(summary.avgMin) }}</strong>
      <span v-if="summary.coldest" class="stat-note">
        Menor {{ formatTemp(summary.coldest.tempMin) }} em {{ formatDateBR(summary.coldest.date) }}
      </span>
    </article>
    <article class="stat stat-mean">
      <span class="stat-label">Temperatura média</span>
      <strong class="stat-value">{{ formatTemp(summary.avgMean) }}</strong>
      <span class="stat-note">{{ summary.days }} dia(s) analisados</span>
    </article>
    <article class="stat stat-rain">
      <span class="stat-label">Precipitação total</span>
      <strong class="stat-value">{{ formatNumber(summary.totalPrecipitation) }} mm</strong>
      <span class="stat-note">{{ summary.rainyDays }} dia(s) com chuva ≥ 1 mm</span>
    </article>
    <article class="stat stat-wind">
      <span class="stat-label">Rajada máxima</span>
      <strong class="stat-value">{{ summary.maxWind === null ? "—" : formatNumber(summary.maxWind) + " km/h" }}</strong>
      <span v-if="summary.wettest" class="stat-note">
        Dia mais chuvoso: {{ formatDateBR(summary.wettest.date) }} ({{ formatNumber(summary.wettest.precipitation) }} mm)
      </span>
    </article>
  </div>
</template>
