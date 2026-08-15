const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const config = require('./config');
const weatherRouter = require('./routes/weather');
const { WeatherApiError } = require('./utils/openWeatherClient');

const app = express();

app.use(express.json());
app.use(
  cors({
    origin: config.corsOrigin,
  })
);

// Protects the OpenWeatherMap key/quota from being drained by abusive clients,
// since the frontend never talks to OpenWeatherMap directly.
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down and try again shortly.' },
});
app.use('/api/', limiter);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptimeSeconds: process.uptime() });
});

app.use('/api/weather', weatherRouter);

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Centralized error handler — every route calls next(err) into here instead
// of formatting error responses inline.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof WeatherApiError) {
    return res.status(err.statusCode).json({
      error: err.message,
      details: config.isProduction ? undefined : err.details,
    });
  }

  // eslint-disable-next-line no-console
  console.error('Unexpected server error:', err);
  return res.status(500).json({ error: 'Internal server error.' });
});

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`Weather API proxy listening on http://localhost:${config.port}`);
});
