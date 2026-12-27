'use strict';

// Client for the bridge on mini (~/homelab/rehau). Signs in with the app settings, again when the token expires.
module.exports = class Bridge {
  constructor(settings, fetchFn = fetch) { this.settings = settings; this.fetch = fetchFn; this.token = null; }

  async raw(method, path, body, token) {
    const { url } = this.settings();
    if (!url) throw new Error('The app has no bridge address yet');
    return this.fetch(url + path, {
      method, signal: AbortSignal.timeout(45000), // a write waits for the box, which can be slow
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  }

  async login() {
    const { username, password } = this.settings();
    const r = await this.raw('POST', '/api/v1/auth/login', { username, password });
    if (!r.ok) throw new Error(r.status === 401 ? 'The bridge refused the login' : `Bridge sign-in failed (${r.status})`);
    this.token = (await r.json()).token;
  }

  async call(method, path, body) {
    if (!this.token) await this.login();
    let r = await this.raw(method, path, body, this.token);
    if (r.status === 401) { await this.login(); r = await this.raw(method, path, body, this.token); }
    if (!r.ok) throw new Error(`The heating did not accept the change (${r.status})`);
    return r.json();
  }

  rooms() { return this.call('GET', '/api/v1/rooms'); }
  system() { return this.call('GET', '/api/v1/system'); }
  setTarget(id, value) { return this.call('PATCH', `/api/v1/rooms/${encodeURIComponent(id)}`, { setpoint: value }); }
  setMode(id, mode) { return this.call('PATCH', `/api/v1/rooms/${encodeURIComponent(id)}`, { mode }); }
  setHome(level) { return this.call('PUT', '/api/v1/system/energy_level', { level }); }
};
