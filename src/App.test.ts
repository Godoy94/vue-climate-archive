import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.vue";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const archiveBody = {
  timezone: "America/Sao_Paulo",
  elevation: 760,
  daily: {
    time: ["2024-01-01", "2024-01-02", "2024-01-03"],
    temperature_2m_max: [27.3, 28.9, 29.2],
    temperature_2m_min: [17.5, 17.8, 19.2],
    precipitation_sum: [0.3, 2.5, 32.7],
    wind_speed_10m_max: [21, 19.7, 16.6],
  },
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("carrega o histórico padrão de São Paulo ao montar", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(archiveBody));
    vi.stubGlobal("fetch", fetchMock);
    const wrapper = mount(App);
    await flushPromises();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("archive-api.open-meteo.com");
    expect(wrapper.get('[data-testid="results-title"]').text()).toContain("São Paulo");
    expect(wrapper.find('[data-testid="summary-cards"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="climate-chart"]').exists()).toBe(true);
  });

  it("mostra erro e permite tentar novamente", async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError("offline")).mockResolvedValueOnce(jsonResponse(archiveBody));
    vi.stubGlobal("fetch", fetchMock);
    const wrapper = mount(App);
    await flushPromises();
    expect(wrapper.get('[data-testid="error-state"]').text()).toContain("Sem conexão");
    await wrapper.get('[data-testid="error-state"] button').trigger("click");
    await flushPromises();
    expect(wrapper.find('[data-testid="summary-cards"]').exists()).toBe(true);
  });

  it("mostra estado vazio quando não há registros", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ daily: { time: [] } })));
    const wrapper = mount(App);
    await flushPromises();
    expect(wrapper.find('[data-testid="empty-state"]').exists()).toBe(true);
  });

  it("valida o intervalo antes de consultar", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(archiveBody));
    vi.stubGlobal("fetch", fetchMock);
    const wrapper = mount(App);
    await flushPromises();
    await wrapper.get('[data-testid="start-date"]').setValue("2024-05-10");
    await wrapper.get('[data-testid="end-date"]').setValue("2024-05-01");
    await wrapper.get('[data-testid="load-button"]').trigger("click");
    await flushPromises();
    expect(wrapper.get('[data-testid="validation-error"]').text()).toContain("anterior");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("busca cidades e troca o local selecionado", async () => {
    const fetchMock = vi.fn(async (input: string) => {
      if (String(input).includes("geocoding")) {
        return jsonResponse({
          results: [
            { id: 1, name: "Curitiba", admin1: "Paraná", country: "Brasil", latitude: -25.4, longitude: -49.2 },
            { id: 2, name: "Curitiba", admin1: "Chihuahua", country: "México", latitude: 19.1, longitude: -98.2 },
          ],
        });
      }
      return jsonResponse(archiveBody);
    });
    vi.stubGlobal("fetch", fetchMock);
    const wrapper = mount(App);
    await flushPromises();
    await wrapper.get('[data-testid="city-input"]').setValue("Curitiba");
    await wrapper.get('[data-testid="city-search"]').trigger("submit");
    await flushPromises();
    const options = wrapper.findAll('[data-testid="place-options"] button');
    expect(options).toHaveLength(2);
    await options[0].trigger("click");
    await flushPromises();
    expect(wrapper.get('[data-testid="selected-place"]').text()).toContain("Curitiba, Paraná");
    expect(wrapper.get('[data-testid="results-title"]').text()).toContain("Curitiba");
    expect(wrapper.find('[data-testid="recent-list"]').exists()).toBe(true);
  });

  it("exige ao menos 2 letras na busca de cidade", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(archiveBody)));
    const wrapper = mount(App);
    await flushPromises();
    await wrapper.get('[data-testid="city-input"]').setValue("a");
    await wrapper.get('[data-testid="city-search"]').trigger("submit");
    expect(wrapper.text()).toContain("pelo menos 2 letras");
  });

  it("alterna a tabela diária", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(archiveBody)));
    const wrapper = mount(App);
    await flushPromises();
    expect(wrapper.find('[data-testid="daily-table"]').exists()).toBe(false);
    const toggle = wrapper.findAll("button").find((b) => b.text() === "Ver tabela diária");
    await toggle!.trigger("click");
    expect(wrapper.findAll('[data-testid="daily-table"] tbody tr')).toHaveLength(3);
  });
});
