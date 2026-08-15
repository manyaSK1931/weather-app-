import React, { useState } from 'react';

export default function SearchBar({ onSearchCity, onUseLocation, loading }) {
  const [input, setInput] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed) {
      onSearchCity(trimmed);
    }
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Search city (e.g. London, Mangalore, Tokyo)"
        aria-label="City name"
        disabled={loading}
      />
      <button type="submit" disabled={loading || !input.trim()}>
        {loading ? 'Searching…' : 'Search'}
      </button>
      <button
        type="button"
        className="location-btn"
        onClick={onUseLocation}
        disabled={loading}
        title="Use my current location"
      >
        📍 My Location
      </button>
    </form>
  );
}
