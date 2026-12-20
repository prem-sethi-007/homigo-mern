// Login and sign-up limits, as they work on Render behind Cloudflare.
process.env.RENDER = 'true';
process.env.LOGIN_RATE_LIMIT = '3';
process.env.REGISTER_RATE_LIMIT = '2';

const test = require('node:test');
const assert = require('node:assert/strict');
const { startApp } = require('./helpers');

let app;

test.before(async () => {
  app = await startApp();
});
test.after(() => app?.stop());

// Render's own address at the end of X-Forwarded-For changes between requests;
// Cloudflare puts the visitor's address in CF-Connecting-IP.
let hop = 0;
const from = (visitor) => ({
  'CF-Connecting-IP': visitor,
  'X-Forwarded-For': `${visitor}, 172.70.0.${++hop}`,
});
const failLogin = async (visitor) =>
  (
    await app.call('POST', '/auth/login', {
      body: { email: 'nobody@example.com', password: 'wrong-password' },
      headers: from(visitor),
    })
  ).status;

test('failed logins are counted per visitor, whichever proxy they arrive through', async () => {
  for (let i = 0; i < 3; i++) assert.equal(await failLogin('203.0.113.7'), 401);
  assert.equal(await failLogin('203.0.113.7'), 429);
});

test('one visitor reaching the limit does not block another', async () => {
  for (let i = 0; i < 4; i++) await failLogin('203.0.113.20');
  assert.equal(await failLogin('203.0.113.20'), 429);
  assert.equal(await failLogin('198.51.100.9'), 401);
});

test('sign-ups are limited per visitor too', async () => {
  const signUp = async (n) =>
    (
      await app.call('POST', '/auth/register', {
        body: { name: 'A', email: `limit${n}@example.com`, password: 'correct-horse', role: 'tenant' },
        headers: from('203.0.113.50'),
      })
    ).status;
  assert.equal(await signUp(1), 201);
  assert.equal(await signUp(2), 201);
  assert.equal(await signUp(3), 429);
});
