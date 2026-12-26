<script setup lang="ts">
import { ref } from "vue";
import { formatPlace, searchPlaces } from "../services/climateApi";
import type { Place } from "../types/climate";

defineProps<{ selected: Place | null; disabled?: boolean }>();
const emit = defineEmits<{ select: [place: Place] }>();

const term = ref("");
const options = ref<Place[]>([]);
const searching = ref(false);
const searchError = ref("");
const searched = ref(false);

let requestId = 0;

async function search() {
  const query = term.value.trim();
  if (query.length < 2) {
    searchError.value = "Digite pelo menos 2 letras para buscar uma cidade.";
    return;
  }
  const id = ++requestId;
  searching.value = true;
  searchError.value = "";
  try {
    const places = await searchPlaces(query);
    if (id !== requestId) return;
    options.value = places;
    searched.value = true;
    if (places.length === 1) choose(places[0]);
  } catch (err) {
    if (id !== requestId) return;
    options.value = [];
    searchError.value = err instanceof Error ? err.message : "Não foi possível buscar cidades.";
  } finally {
    if (id === requestId) searching.value = false;
  }
}

function choose(place: Place) {
  emit("select", place);
  options.value = [];
  searched.value = false;
  term.value = "";
}
</script>

<template>
  <div class="place-search">
    <form class="field-row" role="search" @submit.prevent="search">
      <div class="field grow">
        <label for="city-input">Cidade</label>
        <input
          id="city-input"
          v-model="term"
          type="search"
          placeholder="Ex.: São Paulo, Curitiba, Lisboa"
          autocomplete="off"
          data-testid="city-input"
        />
      </div>
      <button type="submit" class="btn btn-secondary" :disabled="searching || disabled" data-testid="city-search">
        {{ searching ? "Buscando…" : "Buscar cidade" }}
      </button>
    </form>
    <p v-if="selected" class="selected-place" data-testid="selected-place">
      📍 <strong>{{ formatPlace(selected) }}</strong>
      <span class="muted small">{{ selected.latitude.toFixed(2) }}, {{ selected.longitude.toFixed(2) }}</span>
    </p>
    <p v-if="searchError" class="inline-error" role="alert">{{ searchError }}</p>
    <ul v-if="options.length" class="place-options" data-testid="place-options">
      <li v-for="place in options" :key="place.id">
        <button type="button" @click="choose(place)">{{ formatPlace(place) }}</button>
      </li>
    </ul>
    <p v-else-if="searched && !searching" class="muted small" data-testid="place-empty">Nenhuma cidade encontrada.</p>
  </div>
</template>
