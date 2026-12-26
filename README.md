# Arquivo Climático

Arquivo climático histórico construído com **Vue 3.5.48** (`<script setup lang="ts">`, Composition API + composables) e **TypeScript**, consumindo a **Open-Meteo Historical Weather API** e a **Open-Meteo Geocoding API** (públicas e sem chave de API).

![Captura de tela do Arquivo Climático](docs/screenshot.png)

## Funcionalidades

- **Busca de cidades** brasileiras e mundiais pela geocodificação da Open-Meteo, com lista de resultados.
- **Intervalo de datas** livre (desde 1940, até 366 dias) ou períodos rápidos: 7, 30 e 90 dias e ano anterior.
- **Validação do período** com mensagens em português (datas inválidas, início após o fim, atraso do arquivo).
- **Resumo do período**: média das máximas, média das mínimas, temperatura média, precipitação total, dias com chuva, dia mais quente, mais frio, mais chuvoso e rajada máxima.
- **Gráfico comparativo em SVG** com linhas de máxima e mínima e barras de precipitação.
- **Tabela diária** com máxima, mínima, amplitude térmica, chuva e vento.
- **Exportação CSV** (separador `;` e vírgula decimal).
- **Consultas recentes** salvas no `localStorage`.
- **Estados de carregamento, erro com nova tentativa e estado vazio**.

## API utilizada

- Geocodificação: `https://geocoding-api.open-meteo.com/v1/search?name=...&language=pt`
- Histórico: `https://archive-api.open-meteo.com/v1/archive?latitude=...&longitude=...&start_date=...&end_date=...&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max`

## Stack

- **Vue 3.5.48** (Composition API + `<script setup lang="ts">` + composables)
- **TypeScript 6** (modo estrito + `vue-tsc`)
- **Vite 8** + `@vitejs/plugin-vue`
- **Vitest 5** + `@vue/test-utils` + jsdom (testes com `fetch` mockado, sem rede)
- **ESLint 10** + `eslint-plugin-vue` + `typescript-eslint`
- **GitHub Actions** (CI em Node 22: lint, testes e build)

## Estrutura de pastas

```text
src/
├── components/ (PlaceSearch, SummaryCards, ClimateChart, DailyTable, StatePanel)
├── composables/ (useLocalStorage, useRecentPlaces)
├── services/ (climateApi)
├── types/ (climate)
├── utils/ (climate: datas, estatísticas, escala do gráfico, CSV)
├── App.vue
├── main.ts
└── style.css
```

## Como rodar

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm run lint     # ESLint
npm test         # testes unitários e de componente
npm run build    # checagem de tipos + build de produção
npm run preview  # pré-visualiza o build
```

Nenhuma chave de API é necessária.
