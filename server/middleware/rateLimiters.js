const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

// Rate limiting slows down password guessing and fake-account spam.
// Each limiter counts requests per client IP address (in memory, so the
// counts reset when the server restarts). When the limit is hit the server
// answers 429 Too Many Requests until the time window has passed.
//
// The limits can be changed with environment variables without a code change.

// The address to count requests by.
//
// On Render a request passes through Cloudflare and then Render's own proxies,
// so req.ip is one of their addresses: it changes between requests from one
// visitor, and is shared by many visitors. Cloudflare sends the visitor's real
// address in CF-Connecting-IP and refuses requests that try to set it
// themselves. Anywhere else that header could be faked, so req.ip is used.
function visitorKey(req) {
  const address = process.env.RENDER && req.get('cf-connecting-ip');
  return ipKeyGenerator(address || req.ip);
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

// Login: max 10 FAILED attempts per 15 minutes per IP.
// Successful logins are not counted (skipSuccessfulRequests), so a user who
// types the right password is never slowed down by their earlier typos.
const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: Number(process.env.LOGIN_RATE_LIMIT) || 10,
  skipSuccessfulRequests: true,
  keyGenerator: visitorKey,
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
  keyGenerator: visitorKey,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many accounts created from this network. Please try again later.',
  },
});

module.exports = { loginLimiter, registerLimiter };
