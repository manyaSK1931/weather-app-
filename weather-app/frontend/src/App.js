import React, { useEffect, useState, useCallback } from 'react';
import SearchBar from './components/SearchBar';
import WeatherCard from './components/WeatherCard';
import ForecastList from './components/ForecastList';
import { ErrorBanner, LoadingSpinner } from './components/StatusBanners';
import { fetchCurrentWeather, fetchForecast, ApiError } from './api/weatherApi';
import './App.css';

const LAST_CITY_KEY = 'weather-app:last-city';
const LAST_WEATHER_KEY = 'weather-app:last-weather';

function App() {
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [units, setUnits] = useState('metric');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastQuery, setLastQuery] = useState(null); // { city } or { lat, lon }

  const runSearch = useCallback(
    async (query, unitsOverride) => {
      const effectiveUnits = unitsOverride || units;
      setLoading(true);
      setError(null);
      setLastQuery(query);

      try {
        const [currentData, forecastData] = await Promise.all([
          fetchCurrentWeather({ ...query, units: effectiveUnits }),
          query.city ? fetchForecast({ city: query.city, units: effectiveUnits }) : Promise.resolve(null),
        ]);

        setWeather(currentData);
        setForecast(forecastData);

        // Persist a local fallback so a page reload without network still shows something.
        try {
          localStorage.setItem(LAST_WEATHER_KEY, JSON.stringify({ weather: currentData, forecast: forecastData }));
          if (query.city) localStorage.setItem(LAST_CITY_KEY, query.city);
        } catch (storageErr) {
          // Storage can fail in private browsing modes — non-critical, ignore.
        }
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Something unexpected went wrong. Please try again.');
        }

        // Fall back to last known good data instead of a blank screen, if we have nothing yet.
        if (!weather) {
          const cachedRaw = localStorage.getItem(LAST_WEATHER_KEY);
          if (cachedRaw) {
            try {
              const cached = JSON.parse(cachedRaw);
              setWeather(cached.weather);
              setForecast(cached.forecast);
            } catch (parseErr) {
              // Corrupted local cache — ignore and leave state empty.
            }
          }
        }
      } finally {
        setLoading(false);
      }
    },
    [units, weather]
  );

  function handleSearchCity(city) {
    runSearch({ city });
  }

  function handleUseLocation() {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        runSearch({ lat: latitude, lon: longitude });
      },
      (geoErr) => {
        setLoading(false);
        setError('Could not get your location. Please search for a city instead.');
      },
      { timeout: 10000 }
    );
  }

  function handleUnitsChange(newUnits) {
    setUnits(newUnits);
    if (lastQuery) {
      runSearch(lastQuery, newUnits);
    }
  }

  function handleRetry() {
    if (lastQuery) {
      runSearch(lastQuery);
    }
  }

  // On first load: try last searched city, else fall back to whatever was cached locally.
  useEffect(() => {
    const lastCity = localStorage.getItem(LAST_CITY_KEY);
    if (lastCity) {
      runSearch({ city: lastCity });
    } else {
      const cachedRaw = localStorage.getItem(LAST_WEATHER_KEY);
      if (cachedRaw) {
        try {
          const cached = JSON.parse(cachedRaw);
          setWeather(cached.weather);
          setForecast(cached.forecast);
        } catch (parseErr) {
          // ignore corrupted cache
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>🌤️ Weather Forecast</h1>
        <div className="units-toggle">
          <button
            className={units === 'metric' ? 'active' : ''}
            onClick={() => handleUnitsChange('metric')}
          >
            °C
          </button>
          <button
            className={units === 'imperial' ? 'active' : ''}
            onClick={() => handleUnitsChange('imperial')}
          >
            °F
          </button>
        </div>
      </header>

      <SearchBar onSearchCity={handleSearchCity} onUseLocation={handleUseLocation} loading={loading} />

      <ErrorBanner message={error} onRetry={lastQuery ? handleRetry : undefined} />

      {loading && !weather && <LoadingSpinner />}

      {weather && <WeatherCard weather={weather} />}
      {forecast && <ForecastList forecast={forecast} />}

      {!loading && !weather && !error && (
        <p className="empty-state">Search a city or use your location to see the forecast.</p>
      )}
    </div>
  );
}

export default App;
