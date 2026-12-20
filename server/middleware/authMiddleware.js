const jwt = require('jsonwebtoken');
const User = require('../models/User');

function bearerToken(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

async function protect(req, res, next) {
  const token = bearerToken(req);
  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Not authorized, token invalid' });
  }

  // Looked up separately from the token check: a database failure must not be
  // reported as a bad token, because the client logs the user out on a 401.
  try {
    req.user = await User.findById(decoded.id);
  } catch (err) {
    console.error('protect error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
  if (!req.user) {
    return res.status(401).json({ message: 'User no longer exists' });
  }
  next();
}

// For pages anyone can open: sets req.user when the visitor has a valid token,
// and carries on as a logged-out visitor in every other case.
async function optionalAuth(req, res, next) {
  const token = bearerToken(req);
  if (token) {
    try {
      const { id } = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(id);
    } catch {
      // Not logged in.
    }
  }
  next();
}

function requireRole(role) {
  return function (req, res, next) {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized' });
    }
    if (req.user.role !== role) {
      return res
        .status(403)
        .json({ message: `Only ${role}s can perform this action` });
    }
    next();
  };
}

module.exports = { protect, optionalAuth, requireRole };
