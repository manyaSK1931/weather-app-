import React from 'react';

export default function ForecastList({ forecast }) {
  if (!forecast || !forecast.daily || forecast.daily.length === 0) return null;

  return (
    <div className="forecast-list">
      <h3>5-Day Forecast</h3>
      <div className="forecast-days">
        {forecast.daily.map((day) => (
          <div className="forecast-day" key={day.date}>
            <div className="forecast-date">
              {new Date(day.date).toLocaleDateString(undefined, {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
            </div>
            {day.icon && (
              <img
                src={`https://openweathermap.org/img/wn/${day.icon}.png`}
                alt={day.description}
              />
            )}
            <div className="forecast-temp">
              {Math.round(day.tempMax)}° / {Math.round(day.tempMin)}°
            </div>
            <div className="forecast-desc">{day.description}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
