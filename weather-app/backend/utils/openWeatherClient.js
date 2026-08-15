const axios = require('axios');
const config = require('../config');

// A small typed error so route handlers can decide the right HTTP status
// instead of every caller re-parsing axios error shapes.
class WeatherApiError extends Error {
  constructor(message, statusCode, details) {
    super(message);
    this.name = 'WeatherApiError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

const client = axios.create({
  baseURL: config.openWeather.baseUrl,
  timeout: 8000,
});

/**
 * Fetch current weather for a city name.
 * @param {string} city
 * @param {string} units - 'metric' | 'imperial' | 'standard'
 */
async function getCurrentWeatherByCity(city, units = 'metric') {
  try {
    const response = await client.get('/weather', {
      params: { q: city, units, appid: config.openWeather.apiKey },
    });
    return response.data;
  } catch (err) {
    throw normalizeError(err, city);
  }
}

/**
 * Fetch current weather by geographic coordinates.
 */
async function getCurrentWeatherByCoords(lat, lon, units = 'metric') {
  try {
    const response = await client.get('/weather', {
      params: { lat, lon, units, appid: config.openWeather.apiKey },
    });
    return response.data;
  } catch (err) {
    throw normalizeError(err, `${lat},${lon}`);
  }
}

/**
 * Fetch 5-day / 3-hour forecast for a city name.
 */
async function getForecastByCity(city, units = 'metric') {
  try {
    const response = await client.get('/forecast', {
      params: { q: city, units, appid: config.openWeather.apiKey },
    });
    return response.data;
  } catch (err) {
    throw normalizeError(err, city);
  }
}

function normalizeError(err, subject) {
  if (err.response) {
    // OpenWeatherMap responded with an error status (404 city not found, 401 bad key, 429 rate limit, etc.)
    const status = err.response.status;
    const owmMessage = err.response.data && err.response.data.message;

    if (status === 404) {
      return new WeatherApiError(`Location "${subject}" was not found.`, 404, owmMessage);
    }
    if (status === 401) {
      return new WeatherApiError(
        'Weather provider rejected the API key. Check OPENWEATHER_API_KEY on the server.',
        502,
        owmMessage
      );
    }
    if (status === 429) {
      return new WeatherApiError(
        'Weather provider rate limit exceeded. Please try again shortly.',
        429,
        owmMessage
      );
    }
    return new WeatherApiError(
      owmMessage || 'Weather provider returned an error.',
      502,
      owmMessage
    );
  }

  if (err.code === 'ECONNABORTED') {
    return new WeatherApiError('Weather provider timed out. Please try again.', 504, err.message);
  }

  // Network error, DNS failure, etc. — provider unreachable.
  return new WeatherApiError(
    'Could not reach the weather provider. Please try again later.',
    503,
    err.message
  );
}

module.exports = {
  getCurrentWeatherByCity,
  getCurrentWeatherByCoords,
  getForecastByCity,
  WeatherApiError,
};
