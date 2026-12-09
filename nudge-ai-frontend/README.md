# Nudge.ai

Nudge.ai is a browser-only React prototype for business intelligence and decision support. It helps users understand what happened, investigate why it may have happened, explore a transparent forecast baseline, and turn evidence into practical next actions.

## Current scope

The frontend demonstrates dashboard KPIs, browser-side CSV management, analytics, evidence-led insight/diagnosis rules, forecast and risk prototypes, an assistant, recommendations, reports and role-aware access management. Imported files remain local to the browser. AI and ML labels are qualified: current results are deterministic rules and structured mock responses, not deployed models.

## Stack

React, Vite, React Router, Material UI, Lucide React, Recharts and browser LocalStorage. Pure calculations are covered by Node's built-in test runner.

## Run locally

```bash
npm install
npm run dev
```

Quality checks:

```bash
npm run lint
npm test
npm run build
```

## Structure

`src/pages` contains screens, `src/components` contains layout/guards, `src/services` contains mock API boundaries and persistence, `src/utils` contains pure calculations, and `documentation` contains the audit, architecture, feature status and user guide.

## Demo accounts

Use `owner@nudge.ai` for Owner access or `employee@nudge.ai` for Employee access. Passwords are intentionally not required in this academic prototype.

## Future development

Replace mock services with FastAPI endpoints and a database, add real identity/session management, implement validated AI/ML pipelines, add server-side report generation, and introduce browser-level automated tests. See [documentation/FRONTEND_AUDIT.md](./documentation/FRONTEND_AUDIT.md) for remaining work.
