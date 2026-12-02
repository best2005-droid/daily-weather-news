# Daily Weather & News

Daily Weather & News (`daily-weather-news`) is a Thai-first daily weather and daily news dashboard built with Vite, React, JavaScript, Tailwind CSS v4, and Lucide React. The interface uses a Modern Editorial Bento layout with Light and Dark themes, and connects directly to OpenWeatherMap (Geocoding + Weather API 2.5) and SerpApi Google News through a Vite proxy. Repository rules and Git standards are defined in [AGENTS.md](AGENTS.md), and the development roadmap is tracked in [implementation_plan.md](implementation_plan.md).

The application is implemented on `dev` with the sticky Thai-date header, Light/Dark theme persistence, the live Weather Bento dashboard (OpenWeatherMap Direct Geocoding autocomplete, pinned favorite cities dropdown, current conditions, 24-hour 3-hour forecast, and 5-day forecast), and the Daily News Editorial Feed (SerpApi Thailand Google News headlines, dynamic category tabs from `menu_links`, keyword search, automatic SVG editorial cover fallbacks, and saved bookmarks). The application operates exclusively against live endpoints configured through `.env` with no synthetic mock data mode.

## Project structure

```text
src/
├── components/
│   ├── Header.jsx              # Sticky Thai-date header, API status badge, theme toggle
│   ├── Footer.jsx              # Attribution footer
│   ├── weather/                # WeatherSection, CitySearchBar, CurrentWeatherCard,
│   │                           # WeatherMetricsCard, HourlyForecastCard, DailyForecastCard, WeatherIcon
│   └── news/                   # NewsSection, NewsCategoryTabs, NewsHeroCard, NewsCard, NewsCoverImage
├── hooks/
│   ├── useLocalStorage.js      # Safe localStorage wrapper with try/catch recovery
│   ├── useTheme.js             # Light / Dark mode state on <html> (.dark)
│   ├── useWeather.js           # Weather state, coordinate lookup, and dwn_favorite_cities
│   └── useNews.js              # Google News feed state, topic/search filtering, and dwn_bookmarked_news
├── services/
│   ├── apiConfig.js            # Endpoint map, .env key checks, structured ApiServiceError
│   ├── weatherService.js       # OpenWeatherMap Geocoding + Weather/Forecast client & cache
│   └── newsService.js          # SerpApi Google News client, normalizer & cache
├── utils/
│   ├── weatherFormatters.js    # Default Bangkok config, wind/date/subtitle formatters
│   └── newsCoverGenerator.js   # Deterministic SVG editorial cover generator for missing/broken thumbnails
├── App.jsx                     # Root Bento layout (<WeatherSection /> + <NewsSection />)
├── index.css                   # Tailwind CSS v4 + custom theme variant + fonts
└── main.jsx
```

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

Copy `.env.example` to `.env` in the repository root and populate your keys locally. Never commit `.env` or `.env.local`; both are excluded in `.gitignore`. The client never falls back to synthetic mock data: when either key is absent or blank, the header displays a `.env` setup badge and the service layer throws a structured `ApiServiceError` (`MISSING_API_KEY`) rendered cleanly in the affected section.

Important configuration:

| Variable | Purpose |
|---|---|
| `VITE_OPENWEATHER_API_KEY` | OpenWeatherMap API key for `/geo/1.0/direct`, `/data/2.5/weather`, and `/data/2.5/forecast` |
| `VITE_SERPAPI_KEY` | SerpApi private key for `search.json?engine=google_news` |

Newly issued OpenWeatherMap keys can take 10 minutes to 2 hours to activate on OpenWeatherMap's servers and return HTTP `401` until active. SerpApi free plans enforce strict monthly search quotas; to avoid unnecessary quota consumption while navigating or developing, responses are cached on the client (5 minutes in memory for weather forecasts, 10 minutes in memory for geocoding lookups, and 10 minutes in memory + `sessionStorage` for news) unless explicitly bypassed with `forceRefresh: true`.

## OpenWeatherMap setup and behavior

Weather and city lookup requests are implemented in `src/services/weatherService.js` and routed through `/api/weather` → `https://api.openweathermap.org` (`changeOrigin: true`, stripping the `/api/weather` prefix).

- `searchCities(query, options)` queries `/api/weather/geo/1.0/direct` (minimum 2 characters unless `allowShortQuery: true`), deduplicates results by city/state/country, prefers Thai city names from `local_names.th` when available (falling back to `name`), and caches results in memory for 10 minutes. In `CitySearchBar.jsx`, typing 2 or more characters triggers a debounced (300ms) autocomplete dropdown, while focusing an empty input opens the pinned favorite cities dropdown.
- `fetchWeatherByCity(cityOrLocation, options)` accepts a coordinate location object (resolving string queries via `searchCities` when needed) and requests `/api/weather/data/2.5/weather` and `/api/weather/data/2.5/forecast` in parallel with `lat`, `lon`, `units=metric`, and `lang=th` (default city: `Bangkok`).
- `normalizeWeatherResponse(currentRaw, forecastRaw, resolvedLocation)` outputs a unified view model containing current conditions (temperature, feels-like, min/max, humidity, pressure, visibility in km, wind speed in km/h, sunrise/sunset), `hourly` (the next 8 three-hour intervals with precipitation probability `popPercent`), and `daily` (5 city-local calendar days computed using the API's `timezone` offset, aggregating daily min/max temperatures, peak rain probability, and the midday representative icon).
- HTTP `401`, `404`, `429`, and transport failures are mapped to `API_ERROR_CODES` (`UNAUTHORIZED`, `CITY_NOT_FOUND`, `RATE_LIMIT`, `NETWORK_ERROR`, `API_ERROR`) with Thai user-facing messages.

## SerpApi Google News setup and behavior

News requests are implemented in `src/services/newsService.js` and routed through `/api/serpapi` → `https://serpapi.com` (`changeOrigin: true`, stripping the `/api/serpapi` prefix).

- `fetchDailyNews({ topicToken, query, categoryLabel, forceRefresh, signal })` calls `/api/serpapi/search.json` with `engine=google_news`, `gl=th`, and `hl=th`.
- Following SerpApi Google News constraints, `q` and `topic_token` are strictly mutually exclusive:
  - Calling with neither parameter loads the default Thailand Google News homepage and extracts localized `menu_links` (`title` and `topicToken`) for category tabs.
  - Passing `topicToken` fetches headlines for that specific Google News topic.
  - Passing `query` runs a keyword search (`q`) and ignores any `topicToken`.
- `normalizeNewsResults(rawResults)` handles both flat `news_results` entries and clustered stories (`highlight` plus nested `stories`), normalizes string or object `source` metadata, and assigns deterministic article IDs for bookmarking. Articles without thumbnails or with broken image URLs automatically render SVG editorial cover fallbacks generated by `src/utils/newsCoverGenerator.js` inside `src/components/news/NewsCoverImage.jsx`.
- SerpApi `error` payloads and HTTP `401`/`403`/`429` responses map cleanly to `UNAUTHORIZED`, `RATE_LIMIT`, or `API_ERROR`.

## Theme, layout and browser storage

The UI targets Thai readers (`<html lang="th">`) with `IBM Plex Sans Thai` paired with `Plus Jakarta Sans`, styled using Tailwind CSS v4 (`@import "tailwindcss";`) and class-driven dark mode (`@custom-variant dark (&:where(.dark, .dark *));`) in `src/index.css`.

- **Light mode:** Warm paper canvas (`#F7F6F2`) with `#FFFFFF` Bento cards and `#E6E2D8` borders.
- **Dark mode:** Obsidian canvas (`#0E1116`) with `#161B22` Bento cards and `#262C36` borders.
- **Header and date formatting:** `src/components/Header.jsx` renders the local calendar date using `Intl.DateTimeFormat('th-TH')`, a live API configuration status badge, and an accessible Light/Dark toggle button.

Browser persistence is centralized in `src/hooks/useLocalStorage.js`, which wraps all `window.localStorage` access (including getter access in restricted or sandboxed frames) in `try/catch` to recover cleanly from `SecurityError`, `QuotaExceededError`, or malformed JSON. Active storage keys:

- `dwn_theme` — Active theme (`light` or `dark`), managed by `src/hooks/useTheme.js`
- `dwn_favorite_cities` — Pinned favorite city objects (`id`, `name`, `displayName`, `country`, `state`, `lat`, `lon`), managed by `src/hooks/useWeather.js`
- `dwn_bookmarked_news` — Saved articles, managed by `src/hooks/useNews.js`

## Git workflow and branching

This repository uses a three-tier branching model enforced in [AGENTS.md](AGENTS.md):

- `main` — Verified release commits only (updated from `dev` via `git merge --squash` so each release is a single clean Conventional Commit); direct feature commits to `main` are prohibited.
- `dev` — Integration branch receiving completed feature work with full granular history.
- `feature/*` — Task-scoped branches created from `dev` and merged back via `git merge --no-ff`; active feature branches are preserved so the branch topology remains visible on GitHub.

All commits follow [Conventional Commits](https://www.conventionalcommits.org/) (`<type>(<scope>): <description>` with `feat`, `fix`, `chore`, `style`, `refactor`, or `docs`).

## Verification and operations

```bash
npm run lint
npm run build
npm run dev
```

Before merging releases to `main`, verify:

1. `npm run lint` (`oxlint`) passes with `0 warnings` and `0 errors`.
2. `npm run build` (`vite build`) completes cleanly.
3. Manual browser checks at `http://localhost:5173` (or `npm run preview`) pass in both Light and Dark themes across Desktop and Mobile viewports with zero console errors, including live `/api/weather/*` and `/api/serpapi/*` requests through Vite proxy.
