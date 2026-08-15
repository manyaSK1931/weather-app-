const express = require('express');
const { cache, buildKey } = require('../utils/cache');
const {
  getCurrentWeatherByCity,
  getCurrentWeatherByCoords,
  getForecastByCity,
  WeatherApiError,
} = require('../utils/openWeatherClient');

const router = express.Router();

// Shapes the raw OpenWeatherMap payload into what the frontend actually needs.
// Keeping this on the backend means the frontend never depends on OWM's exact schema.
function shapeCurrentWeather(raw) {
  return {
    city: raw.name,
    country: raw.sys && raw.sys.country,
    coords: raw.coord,
    temperature: raw.main && raw.main.temp,
    feelsLike: raw.main && raw.main.feels_like,
    tempMin: raw.main && raw.main.temp_min,
    tempMax: raw.main && raw.main.temp_max,
    humidity: raw.main && raw.main.humidity,
    pressure: raw.main && raw.main.pressure,
    windSpeed: raw.wind && raw.wind.speed,
    condition: raw.weather && raw.weather[0] && raw.weather[0].main,
    description: raw.weather && raw.weather[0] && raw.weather[0].description,
    icon: raw.weather && raw.weather[0] && raw.weather[0].icon,
    sunrise: raw.sys && raw.sys.sunrise,
    sunset: raw.sys && raw.sys.sunset,
    timezoneOffsetSeconds: raw.timezone,
    observedAt: raw.dt,
  };
}

function shapeForecast(raw) {
  return {
    city: raw.city && raw.city.name,
    country: raw.city && raw.city.country,
    // Collapse the 3-hour buckets into one entry per calendar day (midday reading)
    // since that's usually all a "5-day forecast" UI needs.
    daily: (raw.list || [])
      .filter((entry) => entry.dt_txt && entry.dt_txt.includes('12:00:00'))
      .map((entry) => ({
        date: entry.dt_txt.split(' ')[0],
        temperature: entry.main && entry.main.temp,
        tempMin: entry.main && entry.main.temp_min,
        tempMax: entry.main && entry.main.temp_max,
        condition: entry.weather && entry.weather[0] && entry.weather[0].main,
        description: entry.weather && entry.weather[0] && entry.weather[0].description,
        icon: entry.weather && entry.weather[0] && entry.weather[0].icon,
      })),
  };
}

// Wraps a fetch+shape function with cache-read, cache-write, and stale-fallback logic.
async function withCacheFallback(cacheKey, fetchAndShape) {
  const cached = cache.get(cacheKey);
  if (cached) {
    return { data: cached.data, fromCache: true, stale: false };
  }

  try {
    const fresh = await fetchAndShape();
    cache.set(cacheKey, { data: fresh, cachedAt: Date.now() });
    // Also keep a longer-lived "stale" copy for fallback use if the API goes down later.
    cache.set(`stale:${cacheKey}`, { data: fresh, cachedAt: Date.now() }, 6 * 60 * 60);
    return { data: fresh, fromCache: false, stale: false };
  } catch (err) {
    const staleEntry = cache.get(`stale:${cacheKey}`);
    if (staleEntry) {
      return { data: staleEntry.data, fromCache: true, stale: true, error: err };
    }
    throw err;
  }
}

// GET /api/weather/current?city=London&units=metric
router.get('/current', async (req, res, next) => {
  const { city, lat, lon, units = 'metric' } = req.query;

  if (!city && !(lat && lon)) {
    return res.status(400).json({
      error: 'Provide either a "city" query param or both "lat" and "lon".',
    });
  }

  const cacheKey = city
    ? buildKey('current', { city, units })
    : buildKey('current', { lat, lon, units });

  try {
    const result = await withCacheFallback(cacheKey, async () => {
      const raw = city
        ? await getCurrentWeatherByCity(city, units)
        : await getCurrentWeatherByCoords(lat, lon, units);
      return shapeCurrentWeather(raw);
    });

    return res.json({
      ...result.data,
      meta: { fromCache: result.fromCache, stale: result.stale },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/weather/forecast?city=London&units=metric
router.get('/forecast', async (req, res, next) => {
  const { city, units = 'metric' } = req.query;

  if (!city) {
    return res.status(400).json({ error: 'Provide a "city" query param.' });
  }

  const cacheKey = buildKey('forecast', { city, units });

  try {
    const result = await withCacheFallback(cacheKey, async () => {
      const raw = await getForecastByCity(city, units);
      return shapeForecast(raw);
    });

    return res.json({
      ...result.data,
      meta: { fromCache: result.fromCache, stale: result.stale },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
module.exports.WeatherApiError = WeatherApiError;
