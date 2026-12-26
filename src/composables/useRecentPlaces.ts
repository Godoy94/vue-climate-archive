import { computed } from "vue";
import type { Place } from "../types/climate";
import { useLocalStorage } from "./useLocalStorage";

export const RECENT_PLACES_KEY = "vue-climate-archive:recent";
export const MAX_RECENT = 6;

export function useRecentPlaces() {
  const recent = useLocalStorage<Place[]>(RECENT_PLACES_KEY, []);
  const list = computed(() => (Array.isArray(recent.value) ? recent.value : []));

  function remember(place: Place) {
    recent.value = [place, ...list.value.filter((p) => p.id !== place.id)].slice(0, MAX_RECENT);
  }

  function clear() {
    recent.value = [];
  }

  return { recent: list, remember, clear };
}
