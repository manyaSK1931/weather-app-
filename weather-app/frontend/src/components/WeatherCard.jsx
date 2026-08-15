import React from 'react';

function formatTime(unixSeconds, tzOffsetSeconds) {
  if (!unixSeconds) return '—';
  const date = new Date((unixSeconds + (tzOffsetSeconds || 0)) * 1000);
  return date.toISOString().slice(11, 16); // HH:MM UTC-shifted to city's local time
}

export default function WeatherCard({ weather }) {
  if (!weather) return null;

  const {
    city,
    country,
    temperature,
    feelsLike,
    tempMin,
    tempMax,
    humidity,
    windSpeed,
    condition,
    description,
    icon,
    sunrise,
    sunset,
    timezoneOffsetSeconds,
    meta,
  } = weather;

  return (
    <div className="weather-card">
      {meta?.stale && (
        <div className="stale-banner">
          Showing last known data — live weather is temporarily unavailable.
        </div>
      )}
      <div className="weather-card-header">
        <h2>
          {city}
          {country ? `, ${country}` : ''}
        </h2>
        {icon && (
          <img
            src={`https://openweathermap.org/img/wn/${icon}@2x.png`}
            alt={description || condition}
            className="weather-icon"
          />
        )}
      </div>

      <div className="weather-temp">
        <span className="temp-main">{Math.round(temperature)}°</span>
        <span className="temp-desc">{description}</span>
      </div>

      <div className="weather-details">
        <div>Feels like: {Math.round(feelsLike)}°</div>
        <div>
          Min / Max: {Math.round(tempMin)}° / {Math.round(tempMax)}°
        </div>
        <div>Humidity: {humidity}%</div>
        <div>Wind: {windSpeed} m/s</div>
        <div>Sunrise: {formatTime(sunrise, timezoneOffsetSeconds)}</div>
        <div>Sunset: {formatTime(sunset, timezoneOffsetSeconds)}</div>
      </div>
    </div>
  );
}
