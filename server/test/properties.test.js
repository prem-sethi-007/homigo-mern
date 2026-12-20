// Listings: who can see, change and search them.
process.env.REGISTER_RATE_LIMIT = '1000';

const test = require('node:test');
const assert = require('node:assert/strict');
const { startApp, listing } = require('./helpers');
const Property = require('../models/Property');

let app, owner, tenant;

test.before(async () => {
  app = await startApp();
  owner = await app.signUp('owner');
  tenant = await app.signUp('tenant');
});
test.after(() => app?.stop());
test.beforeEach(() => Property.deleteMany({}));

const create = async (fields, token = owner.token) => {
  const res = await app.call('POST', '/properties', { body: listing(fields), token });
  return res.body.property;
};

test("a visitor who is not logged in does not get the owner's email", async () => {
  const { _id } = await create();
  const res = await app.call('GET', `/properties/${_id}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.property.owner.name, 'Test User');
  assert.ok(!JSON.stringify(res.body).includes(owner.email));
});

test("a bad or expired token does not reveal the owner's email", async () => {
  const { _id } = await create();
  const res = await app.call('GET', `/properties/${_id}`, { token: 'not-a-token' });
  assert.equal(res.status, 200);
  assert.ok(!JSON.stringify(res.body).includes(owner.email));
});

test("a logged-in tenant gets the owner's email, to contact them", async () => {
  const { _id } = await create();
  const res = await app.call('GET', `/properties/${_id}`, { token: tenant.token });
  assert.equal(res.body.property.owner.email, owner.email);
});

test('the list is split into pages, newest first, with no repeats', async () => {
  for (let i = 1; i <= 15; i++) await create({ title: `Home ${i}` });

  const first = (await app.call('GET', '/properties')).body;
  const second = (await app.call('GET', '/properties?page=2')).body;

  assert.equal(first.properties.length, 12);
  assert.equal(first.total, 15);
  assert.equal(first.pages, 2);
  assert.equal(first.properties[0].title, 'Home 15');
  assert.equal(second.properties.length, 3);
  const ids = [...first.properties, ...second.properties].map((p) => p._id);
  assert.equal(new Set(ids).size, 15);
});

test('listings saved at the same moment still split into pages cleanly', async () => {
  const createdAt = new Date();
  await Property.insertMany(
    Array.from({ length: 20 }, (_, i) =>
      listing({ title: `Home ${i}`, owner: owner.id, createdAt })
    )
  );
  const ids = [];
  for (const page of [1, 2, 3, 4]) {
    const res = await app.call('GET', `/properties?limit=5&page=${page}`);
    ids.push(...res.body.properties.map((p) => p._id));
  }
  assert.equal(ids.length, 20);
  assert.equal(new Set(ids).size, 20);
});

test('one request can never ask for more than 50 listings', async () => {
  await Property.insertMany(
    Array.from({ length: 60 }, () => listing({ owner: owner.id }))
  );
  const res = await app.call('GET', '/properties?limit=1000');
  assert.equal(res.body.properties.length, 50);
  assert.equal(res.body.total, 60);
});

test('a page that is not a positive whole number is refused', async () => {
  for (const query of ['page=0', 'page=-1', 'page=1.5', 'page=abc', 'limit=0']) {
    const res = await app.call('GET', `/properties?${query}`);
    assert.equal(res.status, 400, query);
  }
});

test('the list is read through an index, not by sorting every listing', async () => {
  const plan = await Property.find()
    .sort({ createdAt: -1, _id: -1 })
    .limit(12)
    .explain('queryPlanner');
  const text = JSON.stringify(plan.queryPlanner.winningPlan);
  assert.ok(text.includes('IXSCAN'), text);
  assert.ok(!text.includes('"SORT"'), text);
});

test('filters by city, type and rent, and counts only the matches', async () => {
  await create({ title: 'match', city: 'Jaipur', type: 'room', rent: 9000 });
  await create({ city: 'Delhi', type: 'room', rent: 9000 });
  await create({ city: 'Jaipur', type: 'flat', rent: 9000 });
  await create({ city: 'Jaipur', type: 'room', rent: 30000 });

  const res = await app.call(
    'GET',
    '/properties?city=jaipur&type=room&minRent=5000&maxRent=10000'
  );
  assert.deepEqual(res.body.properties.map((p) => p.title), ['match']);
  assert.equal(res.body.total, 1);
});

test('special characters in the city are searched as plain text', async () => {
  await create();
  const res = await app.call('GET', `/properties?city=${encodeURIComponent('.*')}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.properties.length, 0);
});

test('only an owner can add a listing', async () => {
  const asTenant = await app.call('POST', '/properties', {
    body: listing(),
    token: tenant.token,
  });
  assert.equal(asTenant.status, 403);
  const asVisitor = await app.call('POST', '/properties', { body: listing() });
  assert.equal(asVisitor.status, 401);
});

test("an owner cannot change or delete someone else's listing", async () => {
  const { _id } = await create();
  const other = await app.signUp('owner');
  const path = `/properties/${_id}`;

  const edit = await app.call('PUT', path, { body: { rent: 1 }, token: other.token });
  const remove = await app.call('DELETE', path, { token: other.token });

  assert.equal(edit.status, 403);
  assert.equal(remove.status, 403);
  assert.equal((await Property.findById(_id)).rent, 14000);
});

test('the owner of a listing cannot be chosen by the request', async () => {
  const { _id } = await create({ owner: tenant.id });
  assert.equal(String((await Property.findById(_id)).owner), owner.id);
});

test('deleting a listing also removes it from favorites', async () => {
  const { _id } = await create();
  await app.call('POST', `/favorites/${_id}`, { token: tenant.token });
  await app.call('DELETE', `/properties/${_id}`, { token: owner.token });

  const me = await app.call('GET', '/auth/me', { token: tenant.token });
  assert.deepEqual(me.body.user.favorites, []);
});
