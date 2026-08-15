const NodeCache = require('node-cache');
const config = require('../config');

// stdTTL applies to every key unless overridden; checkperiod sweeps
// expired keys periodically so memory doesn't grow unbounded.
const cache = new NodeCache({
  stdTTL: config.cacheTtlSeconds,
  checkperiod: Math.max(60, Math.floor(config.cacheTtlSeconds / 2)),
});

function buildKey(type, params) {
  // Normalize so "London" and "london" (or reordered params) hit the same key.
  const normalized = Object.keys(params)
    .sort()
    .map((k) => `${k}=${String(params[k]).toLowerCase().trim()}`)
    .join('&');
  return `${type}:${normalized}`;
}

module.exports = { cache, buildKey };
