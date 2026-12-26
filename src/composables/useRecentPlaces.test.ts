import { beforeEach, describe, expect, it } from "vitest";
import type { Place } from "../types/climate";
import { MAX_RECENT, RECENT_PLACES_KEY, useRecentPlaces } from "./useRecentPlaces";

const make = (id: number): Place => ({ id, name: "Cidade " + id, latitude: 0, longitude: 0 });

beforeEach(() => {
  localStorage.clear();
});

describe("useRecentPlaces", () => {
  it("começa vazio", () => {
    expect(useRecentPlaces().recent.value).toEqual([]);
  });

  it("adiciona no topo sem duplicar", () => {
    const r = useRecentPlaces();
    r.remember(make(1));
    r.remember(make(2));
    r.remember(make(1));
    expect(r.recent.value.map((p) => p.id)).toEqual([1, 2]);
  });

  it("limita a quantidade de itens", () => {
    const r = useRecentPlaces();
    for (let i = 0; i < MAX_RECENT + 3; i++) r.remember(make(i));
    expect(r.recent.value).toHaveLength(MAX_RECENT);
  });

  it("ignora conteúdo corrompido no localStorage", () => {
    localStorage.setItem(RECENT_PLACES_KEY, "{quebrado");
    expect(useRecentPlaces().recent.value).toEqual([]);
  });

  it("limpa a lista", () => {
    const r = useRecentPlaces();
    r.remember(make(1));
    r.clear();
    expect(r.recent.value).toEqual([]);
  });
});
