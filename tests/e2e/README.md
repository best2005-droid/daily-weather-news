# E2E Tests

Playwright (`playwright-core`) end-to-end test suite for `daily-weather-news`, powered by Node's built-in test runner (`node --test`).

## Run Tests

```bash
cd tests/e2e
npm install
npm test
```

- Requires system Google Chrome or Microsoft Edge (or set `CHROME_PATH` to your browser executable).
- Runs against an isolated Vite dev server automatically, or attach to an existing server via `E2E_BASE_URL=http://127.0.0.1:5173 npm test`.
- API-dependent UI tests in Phases 3–5 use Playwright `page.route()` network interception for `/api/weather/*` and `/api/serpapi/*` so automated test runs do not consume live API quotas.
