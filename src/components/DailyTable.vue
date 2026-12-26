<script setup lang="ts">
import { formatDateBR, formatNumber } from "../utils/climate";
import type { DailyRecord } from "../types/climate";

defineProps<{ records: DailyRecord[] }>();
</script>

<template>
  <div class="table-wrap">
    <table class="daily-table" data-testid="daily-table">
      <thead>
        <tr>
          <th scope="col">Data</th>
          <th scope="col">Máxima</th>
          <th scope="col">Mínima</th>
          <th scope="col">Amplitude</th>
          <th scope="col">Chuva</th>
          <th scope="col">Vento máx.</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in records" :key="r.date">
          <td>{{ formatDateBR(r.date) }}</td>
          <td class="hot">{{ r.tempMax === null ? "—" : formatNumber(r.tempMax) + " °C" }}</td>
          <td class="cold">{{ r.tempMin === null ? "—" : formatNumber(r.tempMin) + " °C" }}</td>
          <td>{{ r.tempMax !== null && r.tempMin !== null ? formatNumber(r.tempMax - r.tempMin) + " °C" : "—" }}</td>
          <td>{{ r.precipitation === null ? "—" : formatNumber(r.precipitation) + " mm" }}</td>
          <td>{{ r.windMax === null ? "—" : formatNumber(r.windMax) + " km/h" }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
