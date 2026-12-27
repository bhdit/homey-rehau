'use strict';
const test = require('node:test'); const assert = require('node:assert');
const Bridge = require('../lib/bridge'); const values = require('../lib/room');
const res = (status, body) => ({ ok: status < 300, status, json: async () => body });

test('signs in once and again after the token expired', async () => {
  const calls = []; let expired = false;
  const b = new Bridge(() => ({ url: 'http://x', username: 'u', password: 'p' }), async (url, o) => {
    calls.push(`${o.method} ${url.slice(8)}`);
    if (url.endsWith('/login')) return res(200, { token: expired ? 'new' : 'old' });
    return expired && o.headers.authorization === 'Bearer old' ? res(401) : res(200, []);
  });
  await b.rooms(); await b.rooms(); expired = true; await b.rooms();
  assert.deepEqual(calls.map((c) => c.split('/').pop()), ['login', 'rooms', 'rooms', 'rooms', 'login', 'rooms']);
});
test('a wrong password is reported', async () => {
  await assert.rejects(new Bridge(() => ({ url: 'http://x' }), async () => res(401)).rooms(), /refused the login/);
});
test('room values', () => {
  assert.deepEqual(values({ temperature: 21.7, setpointHeating: 20, setpointCooling: null, mode: 'program_override' }), { measure_temperature: 21.7, target_temperature: 20, heating_mode: 'program' });
  assert.deepEqual(values({ temperature: null, setpointHeating: null, setpointCooling: 24, mode: 'party' }), { target_temperature: 24 });
});
