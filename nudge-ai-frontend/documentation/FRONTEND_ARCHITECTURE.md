# Frontend architecture

Nudge.ai is a React/Vite single-page application. The current semester uses structured mock services and browser persistence so workflows work without a backend.

## Layers

- `src/pages/`: route-level screens for dashboard, data management, analytics, intelligence, forecasting, assistant, recommendations, reports, login and access management.
- `src/components/`: layout and route guard primitives.
- `src/services/`: mock API boundaries, CSV parsing, exports, deterministic insight/forecast rules and local persistence.
- `src/utils/`: pure aggregation, filtering, formatting and CSV functions.
- `src/context/` and `src/hooks/`: authentication state and access helpers.
- `src/theme.js` and `src/index.css`: the warm ivory, orange and green visual system.
- `test/`: fast Node tests for pure business calculations.

## Data flow

`mockBusinessDataService` combines deterministic demo transactions with imported browser-local rows from `datasetService`. Analysis pages call it asynchronously, derive view models with pure functions, and listen for `DATASET_CHANGE_EVENT` so imports and deletions appear across open screens. This boundary is the intended replacement point for FastAPI calls.

## Personas

- Small business owner: understandable KPIs, evidence-led insights and clear next actions.
- Business analyst: filtering, sorting, comparison, category/product detail and exports.
- Business manager: executive view, forecast/risk context, recommendations and shareable reports.

## Backend replacement seams

Replace the service implementations without rewriting page presentation: dataset catalog/import, analytics queries, insight generation, forecast/risk inference, recommendation state and report generation should become API modules returning consistent `{ success, data, message }` responses. Mock labels and caveats should remain until those implementations are validated.

