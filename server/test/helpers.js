// Starts the real Express app against a throwaway database on this computer.
//
// It never reads .env, because MONGO_URI there can point at the live database.
// Use TEST_MONGO_URI to test against another MongoDB.
const crypto = require('node:crypto');
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'test-secret-used-only-by-the-tests';

const MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017';
const DB_NAME = `homigo_test_${crypto.randomBytes(4).toString('hex')}`;

const PASSWORD = 'correct-horse';

async function startApp() {
  // Required here, not at the top, so a test file can set limits first.
  const app = require('../app');
  await mongoose.connect(MONGO_URI, {
    dbName: DB_NAME,
    serverSelectionTimeoutMS: 3000,
  });
  // Wait for the indexes, so unique rules apply from the first request.
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}/api`;

  async function call(method, path, { body, token, headers } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, headers: res.headers, body: await res.json() };
  }

  // Registers a user and returns their token, id and email.
  async function signUp(role = 'tenant', fields = {}) {
    const email = `${crypto.randomBytes(4).toString('hex')}@example.com`;
    const res = await call('POST', '/auth/register', {
      body: { name: 'Test User', email, password: PASSWORD, role, ...fields },
    });
    if (res.status !== 201) throw new Error(`sign-up failed: ${res.status}`);
    return { token: res.body.token, id: res.body.user._id, email };
  }

  async function stop() {
    server.close();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }

  return { call, signUp, stop };
}

const listing = (fields) => ({
  title: '2BHK near the park',
  type: 'flat',
  city: 'Jaipur',
  rent: 14000,
  ...fields,
});

module.exports = { startApp, listing, PASSWORD };
