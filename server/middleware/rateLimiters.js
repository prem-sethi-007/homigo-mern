const { rateLimit } = require('express-rate-limit');

// Rate limiting slows down password guessing and fake-account spam.
// Each limiter counts requests per client IP address (in memory, so the
// counts reset when the server restarts). When the limit is hit the server
// answers 429 Too Many Requests until the time window has passed.
//
// The limits can be changed with environment variables without a code change.

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

// Login: max 10 FAILED attempts per 15 minutes per IP.
// Successful logins are not counted (skipSuccessfulRequests), so a user who
// types the right password is never slowed down by their earlier typos.
const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: Number(process.env.LOGIN_RATE_LIMIT) || 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7', // send a RateLimit header telling clients their quota
  legacyHeaders: false,
  message: {
    message: 'Too many failed login attempts. Please try again in 15 minutes.',
  },
});

// Register: max 20 sign-ups per hour per IP.
const registerLimiter = rateLimit({
  windowMs: ONE_HOUR,
  limit: Number(process.env.REGISTER_RATE_LIMIT) || 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many accounts created from this network. Please try again later.',
  },
});

module.exports = { loginLimiter, registerLimiter };
