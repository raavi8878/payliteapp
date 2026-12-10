process.env.BANK_DELAY_MS = '0';

const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { createApp } = require('../src/app');
const store = require('../src/store');

let server;
let baseUrl;
let token;

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json();
  return { status: res.status, data };
}

before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

beforeEach(async () => {
  store.reset();
  const { data } = await request('/api/login', {
    method: 'POST',
    auth: false,
    body: { email: 'demo@paylite.app', password: 'demo1234' },
  });
  token = data.token;
});

test('rejects a wrong password', async () => {
  const { status } = await request('/api/login', {
    method: 'POST',
    auth: false,
    body: { email: 'demo@paylite.app', password: 'nope' },
  });
  assert.equal(status, 401);
});

test('requires a login for account data', async () => {
  const { status } = await request('/api/me', { auth: false });
  assert.equal(status, 401);
});

test('starts with a $1,000 balance', async () => {
  const { data } = await request('/api/me');
  assert.equal(data.balance, 1000);
});

test('sends money and records the transfer', async () => {
  const { status, data } = await request('/api/transfers', {
    method: 'POST',
    body: { recipientId: 'ct_alex', amount: 100, note: 'Dinner' },
  });
  assert.equal(status, 201);
  assert.equal(data.balance, 900);
  assert.equal(data.transfer.recipientName, 'Alex Morgan');

  const history = await request('/api/transfers');
  assert.equal(history.data.length, 1);
  assert.equal(history.data[0].amount, 100);
});

test('handles cents correctly', async () => {
  const { data } = await request('/api/transfers', {
    method: 'POST',
    body: { recipientId: 'ct_priya', amount: 0.3 },
  });
  assert.equal(data.balance, 999.7);
});

test('blocks a transfer larger than the balance', async () => {
  const { status, data } = await request('/api/transfers', {
    method: 'POST',
    body: { recipientId: 'ct_alex', amount: 1500 },
  });
  assert.equal(status, 400);
  assert.equal(data.error, 'Insufficient funds.');

  const me = await request('/api/me');
  assert.equal(me.data.balance, 1000);
});

test('rejects a zero or negative amount', async () => {
  for (const amount of [0, -5, 'abc']) {
    const { status } = await request('/api/transfers', {
      method: 'POST',
      body: { recipientId: 'ct_alex', amount },
    });
    assert.equal(status, 400);
  }
});

test('rejects an unknown recipient', async () => {
  const { status } = await request('/api/transfers', {
    method: 'POST',
    body: { recipientId: 'ct_nobody', amount: 10 },
  });
  assert.equal(status, 404);
});

test('demo reset restores the starting balance', async () => {
  await request('/api/transfers', { method: 'POST', body: { recipientId: 'ct_sam', amount: 250 } });
  await request('/api/demo/reset', { method: 'POST', auth: false });

  const me = await request('/api/me');
  assert.equal(me.data.balance, 1000);
  const history = await request('/api/transfers');
  assert.equal(history.data.length, 0);
});
