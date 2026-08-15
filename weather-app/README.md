# Weather Forecast Application

A full-stack weather app: **React** frontend + **Express** backend proxy for the
**OpenWeatherMap** API.

## Why a backend proxy?

The React app never talks to OpenWeatherMap directly and never sees the API key.
All requests go to your own Express server, which holds the key in an environment
variable and forwards the request. This keeps the key out of browser devtools,
bundle source maps, and network tab requests to a third party.

```
React (frontend) --> Express (backend, holds API key) --> OpenWeatherMap
```

## Project structure

```
weather-app/
├── backend/
│   ├── server.js              # Express app, CORS, rate limiting, error handler
│   ├── config.js              # Validated env-based configuration
│   ├── routes/weather.js      # /api/weather/current, /api/weather/forecast
│   └── utils/
│       ├── openWeatherClient.js  # axios calls to OpenWeatherMap + error normalization
│       └── cache.js              # in-memory cache (node-cache)
└── frontend/
    └── src/
        ├── App.js                    # top-level state, async orchestration
        ├── api/weatherApi.js         # fetch wrapper for OUR backend (not OWM)
        └── components/
            ├── SearchBar.jsx
            ├── WeatherCard.jsx
            ├── ForecastList.jsx
            └── StatusBanners.jsx
```

## Setup

### 1. Get an OpenWeatherMap API key
Sign up free at https://openweathermap.org/api. New keys can take a few
minutes to activate.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
# edit .env and paste your OPENWEATHER_API_KEY
npm start
```

Server runs on `http://localhost:5000` by default. Check `http://localhost:5000/health`.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env   # defaults already point at localhost:5000/api
npm start
```

App opens on `http://localhost:3000`.

## API endpoints (backend)

| Method | Path                        | Query params                        |
|--------|-----------------------------|--------------------------------------|
| GET    | `/api/weather/current`      | `city` OR `lat`+`lon`, `units`      |
| GET    | `/api/weather/forecast`     | `city`, `units`                     |
| GET    | `/health`                   | —                                    |

`units` is `metric` (°C, default), `imperial` (°F), or `standard` (Kelvin).

## Key engineering decisions

- **async/await everywhere** — no callback chains, both in the axios calls to
  OpenWeatherMap and in the React data-fetching effects.
- **Caching** — `node-cache` stores each city+units combo for
  `CACHE_TTL_SECONDS` (default 10 min) to cut down on API calls and stay
  within OpenWeatherMap's free-tier rate limits. A longer-lived "stale" copy
  (6 hours) is kept separately so that if OpenWeatherMap is down, the API
  still returns *something* rather than a hard failure — the response
  includes `meta: { fromCache, stale }` so the frontend can show a banner.
- **Rate limiting** — `express-rate-limit` throttles requests per IP so a
  single client can't drain your API quota.
- **Error handling** — `openWeatherClient.js` normalizes axios errors into a
  typed `WeatherApiError` with an appropriate HTTP status (404 city not
  found, 401 bad key, 429 rate limited, 503/504 unreachable/timeout), which
  a single Express error-handling middleware turns into JSON. The frontend's
  `weatherApi.js` similarly normalizes fetch failures into an `ApiError`.
- **Frontend fallback** — the last successful response is mirrored into
  `localStorage`, so a page reload with no network still shows the last
  known weather instead of a blank screen.
- **Environment-based config** — `backend/config.js` reads and validates
  `.env` at startup (fails fast with a clear message if `OPENWEATHER_API_KEY`
  is missing) instead of scattering `process.env` reads across the codebase.

## Production notes

- Set `NODE_ENV=production` on the backend to suppress internal error
  details from API responses.
- Update `CORS_ORIGIN` in the backend `.env` to your deployed frontend
  domain(s), comma-separated.
- Consider swapping `node-cache` for Redis if you deploy multiple backend
  instances, since in-memory cache isn't shared across processes.
