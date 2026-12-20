const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const authRoutes = require('./routes/authRoutes');
const propertyRoutes = require('./routes/propertyRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const roommateRoutes = require('./routes/roommateRoutes');

// The Express app on its own: no database connection and no open port, so the
// tests can run it against a throwaway database. server.js starts it for real.
const app = express();
app.disable('x-powered-by'); // don't advertise the framework in every response

// How many proxies sit in front of the server, so req.ip is read from
// X-Forwarded-For. On Render the rate limiters do not depend on this: they use
// the address Cloudflare reports (see middleware/rateLimiters.js). Locally
// there is no proxy and req.ip is the socket address. Override with TRUST_PROXY.
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));

// CORS: always allow local dev origins, plus any origins listed in
// FRONTEND_URL (comma-separated).
// Requests with no Origin header (curl, health checks, server-to-server)
// are always allowed.
const DEV_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];
const allowedOrigins = [
  ...DEV_ORIGINS,
  ...(process.env.FRONTEND_URL || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
];

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      // Not allowed: return without setting the CORS header.
      // The response still completes normally; the browser blocks it
      // due to the missing Access-Control-Allow-Origin header.
      cb(null, false);
    },
  })
);

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Homigo API is running',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/roommates', roommateRoutes);

// Unknown API routes -> JSON 404 (instead of Express's HTML page)
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Last-resort error handler: bad JSON bodies, etc. Never leaks stack traces.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body too large' });
  }
  console.error('unhandled error:', err);
  res.status(err.status || 500).json({ message: 'Server error' });
});

module.exports = app;
