# Daily Weather & News

Daily Weather & News (`daily-weather-news`) is a Thai-first daily weather and daily news dashboard built with Vite, React, JavaScript, Tailwind CSS v4, and Lucide React. The interface uses a Modern Editorial Bento layout with Light and Dark themes, and connects directly to OpenWeatherMap API 2.5 and SerpApi Google News through a Vite proxy. The current roadmap is documented in [implementation_plan.md](implementation_plan.md); repository standards and Git rules are defined in [AGENTS.md](AGENTS.md).

Phases 1, 2, and 2.5 establish the Vite + Tailwind CSS v4 foundation, the sticky Thai-date header, the responsive Bento workspace shell, `localStorage`-backed theme persistence, and the live API service layer (`src/services/`). Mock data mode has been removed; the application operates exclusively against live endpoints configured through `.env`.

**The live API services and Vite proxy are implemented, while the interactive weather and news UI modules remain pending.** Static linting (`oxlint`), production bundling (`vite build`), the editorial layout shell, and Light/Dark theme persistence are verified. The weather dashboard components (Phase 3), news feed components (Phase 4), favorite cities and article bookmarks (Phase 5), and full end-to-end verification (Phase 6) remain pending; no full-dashboard completion claim is made at this milestone.

## Run a local development instance

Node.js `^20.19.0` or `>=22.12.0` is required so Vite 8 (`rolldown`) and `oxlint` install their Windows native bindings (`@rolldown/binding-win32-x64-msvc` and `@oxlint/binding-win32-x64-msvc`). Lower Node 22 patch releases (such as `22.11.0`) skip these optional native packages during `npm install`.

```bash
git clone https://github.com/best2005-droid/daily-weather-news.git
cd daily-weather-news
npm ci
cp .env.example .env
npm run lint
npm run build
npm run dev
```

Open **http://localhost:5173** in your browser. For a local production bundle check, run `npm run build` followed by `npm run preview`. Both `server.proxy` and `preview.proxy` in `vite.config.js` share the same proxy table, so browser requests to `/api/weather/*` and `/api/serpapi/*` are forwarded server-side without hitting cross-origin CORS blocks.

On Windows PowerShell where execution policy restricts `.ps1` shims, invoke `npm.cmd` and `npx.cmd` instead of `npm` and `npx`. If `nvm-windows` is installed, switch to a supported runtime (for example, `nvm use 24.14.0`) before running `npm ci`.

## Configuration and live APIs

Copy `.env.example` to `.env` in the repository root and populate your keys locally. Never commit `.env` or `.env.local`; both are excluded in `.gitignore`. The client never falls back to synthetic mock data: when either key is absent or blank, the header displays a `.env` setup badge, the workspace banner lists the missing variable names, and the service layer throws a structured `ApiServiceError` (`MISSING_API_KEY`).

Important configuration:

| Variable | Purpose |
|---|---|
| `VITE_OPENWEATHER_API_KEY` | OpenWeatherMap API 2.5 key for `/data/2.5/weather` and `/data/2.5/forecast` |
| `VITE_SERPAPI_KEY` | SerpApi private key for `search.json?engine=google_news` |

Newly issued OpenWeatherMap keys can take 10 minutes to 2 hours to activate on OpenWeatherMap's servers and return HTTP `401` until active. SerpApi free plans enforce strict monthly search quotas; to avoid unnecessary quota consumption while navigating or developing, responses are cached on the client (5 minutes in memory for weather; 10 minutes in memory and `sessionStorage` for news) unless explicitly bypassed with `forceRefresh: true`.

## OpenWeatherMap setup and behavior

Weather requests are implemented in `src/services/weatherService.js` and routed through `/api/weather` → `https://api.openweathermap.org` (`changeOrigin: true`, stripping the `/api/weather` prefix).

- `fetchWeatherByCity(city, options)` requests `/api/weather/data/2.5/weather` and `/api/weather/data/2.5/forecast` in parallel with `units=metric` and `lang=th` (default city: `Bangkok`).
- `normalizeWeatherResponse(currentRaw, forecastRaw)` outputs a unified view model containing current conditions (temperature, feels-like, min/max, humidity, pressure, visibility in km, wind speed in km/h, sunrise/sunset), `hourly` (the next 8 three-hour intervals with precipitation probability `popPercent`), and `daily` (5 city-local calendar days computed using the API's `timezone` offset, aggregating daily min/max temperatures, peak rain probability, and the midday representative icon).
- HTTP `401`, `404`, `429`, and transport failures are mapped to `API_ERROR_CODES` (`UNAUTHORIZED`, `CITY_NOT_FOUND`, `RATE_LIMIT`, `NETWORK_ERROR`, `API_ERROR`) with Thai user-facing messages.

## SerpApi Google News setup and behavior

News requests are implemented in `src/services/newsService.js` and routed through `/api/serpapi` → `https://serpapi.com` (`changeOrigin: true`, stripping the `/api/serpapi` prefix).

- `fetchDailyNews({ topicToken, query, categoryLabel, forceRefresh, signal })` calls `/api/serpapi/search.json` with `engine=google_news`, `gl=th`, and `hl=th`.
- Following SerpApi Google News constraints, `q` and `topic_token` are strictly mutually exclusive:
  - Calling with neither parameter loads the default Thailand Google News homepage and extracts localized `menu_links` (`title` and `topicToken`) for category tabs.
  - Passing `topicToken` fetches headlines for that specific Google News topic.
  - Passing `query` runs a keyword search (`q`) and ignores any `topicToken`.
- `normalizeNewsResults(rawResults)` handles both flat `news_results` entries and clustered stories (`highlight` plus nested `stories`), normalizes string or object `source` metadata, and assigns deterministic article IDs for bookmarking. Articles without thumbnails or with broken image URLs will fall back to generated editorial SVG covers in Phase 4.
- SerpApi `error` payloads and HTTP `401`/`403`/`429` responses map cleanly to `UNAUTHORIZED`, `RATE_LIMIT`, or `API_ERROR`.

## Theme, layout and browser storage

The UI targets Thai readers (`<html lang="th">`) with `IBM Plex Sans Thai` paired with `Plus Jakarta Sans`, styled using Tailwind CSS v4 (`@import "tailwindcss";`) and class-driven dark mode (`@custom-variant dark (&:where(.dark, .dark *));`) in `src/index.css`.

- **Light mode:** Warm paper canvas (`#F7F6F2`) with `#FFFFFF` Bento cards and `#E6E2D8` borders.
- **Dark mode:** Obsidian canvas (`#0E1116`) with `#161B22` Bento cards and `#262C36` borders.
- **Header and date formatting:** `src/components/Header.jsx` renders the local calendar date using `Intl.DateTimeFormat('th-TH')`, a live API configuration status badge, and an accessible Light/Dark toggle button.

Browser persistence is centralized in `src/hooks/useLocalStorage.js`, which wraps all `window.localStorage` access (including getter access in restricted or sandboxed frames) in `try/catch` to recover cleanly from `SecurityError`, `QuotaExceededError`, or malformed JSON. Reserved storage keys:

- `dwn_theme` — Active theme (`light` or `dark`), managed by `src/hooks/useTheme.js`
- `dwn_favorite_cities` — Pinned favorite cities (planned for Phases 3 and 5)
- `dwn_bookmarked_news` — Saved articles (planned for Phases 4 and 5)

## Git workflow and branching

This repository uses a three-tier branching model enforced in [AGENTS.md](AGENTS.md):

- `main` — Verified release commits only (updated from `dev` via `git merge --squash` so each release is a single clean Conventional Commit); direct feature commits to `main` are prohibited.
- `dev` — Integration branch receiving completed feature work with full granular history.
- `feature/*` — Task-scoped branches created from `dev` and merged back via `git merge --no-ff`; feature branches are preserved rather than deleted so the full branch topology remains visible on GitHub.

All commits follow [Conventional Commits](https://www.conventionalcommits.org/) (`<type>(<scope>): <description>` with `feat`, `fix`, `chore`, `style`, `refactor`, or `docs`).

## Tests, verification and operations

```bash
npm run lint
npm run build
cd tests/e2e && npm install && npm test
```

Static checks (`oxlint`) and the production Vite bundle (`vite build`) pass with zero warnings and zero errors on the current branch.

An opaque-box Playwright (`playwright-core`) suite lives under `tests/e2e/` (`tier1-feature-coverage.mjs` through `tier4-real-world.mjs`); see [tests/e2e/README.md](tests/e2e/README.md) for tier flags (`--tier=1..4`, `--verify-build`, `--serve=dev|preview`). Generated reports under `tests/e2e/reports/` are excluded via `.gitignore`. Full E2E execution is scheduled after Phase 5 completes, using Playwright network route interception (`page.route`) on `/api/weather/*` and `/api/serpapi/*` so automated test runs remain deterministic and do not spend live API quotas.
