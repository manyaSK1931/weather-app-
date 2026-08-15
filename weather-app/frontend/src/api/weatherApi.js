// The frontend NEVER calls OpenWeatherMap directly and never sees the API key.
// It only talks to our own Express backend, which holds the key server-side.
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api';

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, params = {}) {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, value);
    }
  });

  let response;
  try {
    response = await fetch(url.toString());
  } catch (networkErr) {
    // fetch() itself throws on network failure (offline, DNS, CORS block, etc.)
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  let body;
  try {
    body = await response.json();
  } catch (parseErr) {
    throw new ApiError('Received an invalid response from the server.', response.status);
  }

  if (!response.ok) {
    throw new ApiError(body.error || `Request failed with status ${response.status}`, response.status);
  }

  return body;
}

export async function fetchCurrentWeather({ city, lat, lon, units = 'metric' }) {
  return request('/weather/current', { city, lat, lon, units });
}

export async function fetchForecast({ city, units = 'metric' }) {
  return request('/weather/forecast', { city, units });
}

export { ApiError };
