// Accounts, tokens and the roommate pages that need a login.
process.env.REGISTER_RATE_LIMIT = '1000';
process.env.LOGIN_RATE_LIMIT = '1000';

const test = require('node:test');
const assert = require('node:assert/strict');
const { startApp, PASSWORD } = require('./helpers');
const User = require('../models/User');

let app;

test.before(async () => {
  app = await startApp();
});
test.after(() => app?.stop());

const login = (email, password = PASSWORD) =>
  app.call('POST', '/auth/login', { body: { email, password } });

test('passwords are stored hashed and never sent back', async () => {
  const { id, email } = await app.signUp();
  const stored = await User.findById(id);
  assert.match(stored.password, /^\$2[aby]\$10\$/);
  const res = await login(email);
  assert.equal(res.status, 200);
  assert.equal(res.body.user.password, undefined);
});

test('an email typed with spaces or capitals still logs in', async () => {
  const { email } = await app.signUp();
  assert.equal((await login(`  ${email.toUpperCase()} `)).status, 200);
});

test('an email can be registered only once, ignoring case and spaces', async () => {
  const { email } = await app.signUp();
  const res = await app.call('POST', '/auth/register', {
    body: { name: 'B', email: ` ${email.toUpperCase()} `, password: PASSWORD, role: 'tenant' },
  });
  assert.equal(res.status, 409);
});

test('a wrong password and an unknown email get the same answer', async () => {
  const { email } = await app.signUp();
  const wrong = await login(email, 'not-the-password');
  const unknown = await login('nobody@example.com');
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong.body, unknown.body);
});

test('query operators cannot be sent in place of an email or password', async () => {
  const { email } = await app.signUp();
  assert.equal((await login({ $ne: null })).status, 400);
  assert.equal((await login(email, { $ne: null })).status, 400);
});

test('a missing or made-up token is refused', async () => {
  assert.equal((await app.call('GET', '/auth/me')).status, 401);
  assert.equal((await app.call('GET', '/auth/me', { token: 'nope' })).status, 401);
});

test('a database failure is a 500, so the app does not log the user out', async (t) => {
  const { token } = await app.signUp();
  t.mock.method(console, 'error', () => {});
  t.mock.method(User, 'findById', async () => {
    throw new Error('connection lost');
  });
  const res = await app.call('GET', '/auth/me', { token });
  assert.equal(res.status, 500);
});

test('roommates are ranked best match first, without the user', async () => {
  const me = await app.signUp();
  const near = await app.signUp('tenant', { name: 'Near' });
  const far = await app.signUp('tenant', { name: 'Far' });
  const save = (user, body) =>
    app.call('POST', '/roommates/me', { token: user.token, body });
  await save(me, { city: 'Jaipur', budgetMin: 5000, budgetMax: 9000, smoking: 'no' });
  await save(far, { city: 'Delhi', budgetMin: 20000, budgetMax: 30000, smoking: 'yes' });
  await save(near, { city: 'jaipur', budgetMin: 5000, budgetMax: 9000, smoking: 'no' });

  const res = await app.call('GET', '/roommates/recommendations', { token: me.token });
  const names = res.body.profiles.map((p) => p.profile.user.name);
  assert.deepEqual(names, ['Near', 'Far']);
  assert.ok(!JSON.stringify(res.body).includes(near.email));
});
