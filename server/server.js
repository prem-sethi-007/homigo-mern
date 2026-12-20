const dotenv = require('dotenv');

// Load .env before anything that reads settings from it (the rate limits do).
dotenv.config();

const connectDB = require('./config/db');
const app = require('./app');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not defined in .env');
  process.exit(1);
}

if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.length < 32) {
  console.error(
    'JWT_SECRET is too short for production (use 32+ random characters).'
  );
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0';

// Only start accepting requests once the database is reachable.
connectDB()
  .then(() => {
    app.listen(PORT, HOST, () => {
      console.log(`Homigo server listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
