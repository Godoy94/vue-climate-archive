<script setup lang="ts">
import { computed } from "vue";
import {
  formatShortDate,
  lineSegments,
  pointsToPath,
  precipitationMax,
  temperatureScale,
  tickIndexes,
} from "../utils/climate";
import type { DailyRecord } from "../types/climate";

const props = defineProps<{ records: DailyRecord[] }>();

const WIDTH = 760;
const HEIGHT = 320;
const PAD = { top: 20, bottom: 40, left: 48, right: 48 };

const scale = computed(() => temperatureScale(props.records));
const rainMax = computed(() => precipitationMax(props.records));
const innerH = HEIGHT - PAD.top - PAD.bottom;
const innerW = WIDTH - PAD.left - PAD.right;

const maxSegments = computed(() =>
  lineSegments(props.records.map((r) => r.tempMax), scale.value, WIDTH, HEIGHT, PAD).map(pointsToPath),
);
const minSegments = computed(() =>
  lineSegments(props.records.map((r) => r.tempMin), scale.value, WIDTH, HEIGHT, PAD).map(pointsToPath),
);

function yTemp(value: number): number {
  const ratio = (value - scale.value.min) / (scale.value.max - scale.value.min || 1);
  return PAD.top + innerH * (1 - ratio);
}

const bars = computed(() => {
  const n = props.records.length;
  const slot = innerW / Math.max(n, 1);
  const barW = Math.max(1.5, Math.min(18, slot * 0.6));
  return props.records.map((r, i) => {
    const rain = r.precipitation ?? 0;
    const h = (rain / rainMax.value) * innerH * 0.6;
    const cx = PAD.left + slot * i + slot / 2;
    return { x: cx - barW / 2, y: PAD.top + innerH - h, w: barW, h, date: r.date, rain: r.precipitation };
  });
});

const xTicks = computed(() => {
  const n = props.records.length;
  const slot = innerW / Math.max(n, 1);
  return tickIndexes(n, 7).map((i) => ({ x: PAD.left + slot * i + slot / 2, label: formatShortDate(props.records[i].date) }));
});
</script>

<template>
  <figure class="chart" data-testid="climate-chart">
    <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" role="img" aria-label="Gráfico de temperaturas máximas e mínimas e precipitação diária">
      <g class="grid">
        <template v-for="tick in scale.ticks" :key="tick">
          <line :x1="PAD.left" :x2="WIDTH - PAD.right" :y1="yTemp(tick)" :y2="yTemp(tick)" />
          <text :x="PAD.left - 8" :y="yTemp(tick) + 4" text-anchor="end">{{ tick }}°</text>
        </template>
      </g>
      <g class="bars">
        <rect v-for="bar in bars" :key="bar.date" :x="bar.x" :y="bar.y" :width="bar.w" :height="bar.h" rx="2">
          <title>{{ formatShortDate(bar.date) }}: {{ bar.rain ?? "—" }} mm</title>
        </rect>
      </g>
      <text :x="WIDTH - PAD.right + 8" :y="PAD.top + innerH * 0.4 + 4" class="rain-axis">{{ rainMax }} mm</text>
      <text :x="WIDTH - PAD.right + 8" :y="PAD.top + innerH + 4" class="rain-axis">0</text>
      <path v-for="(d, i) in maxSegments" :key="'max' + i" :d="d" class="line line-max" />
      <path v-for="(d, i) in minSegments" :key="'min' + i" :d="d" class="line line-min" />
      <g class="x-axis">
        <text v-for="tick in xTicks" :key="tick.label + tick.x" :x="tick.x" :y="HEIGHT - 14" text-anchor="middle">{{ tick.label }}</text>
      </g>
    </svg>
    <figcaption class="legend">
      <span><i class="swatch swatch-max"></i> Máxima (°C)</span>
      <span><i class="swatch swatch-min"></i> Mínima (°C)</span>
      <span><i class="swatch swatch-rain"></i> Precipitação (mm)</span>
    </figcaption>
  </figure>
</template>
