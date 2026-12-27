'use strict';

const Homey = require('homey');
const values = require('../../lib/room');

module.exports = class RoomDevice extends Homey.Device {
  async onInit() {
    this.registerCapabilityListener('target_temperature', async (v) => this.show(await this.write(() => this.homey.app.bridge.setTarget(this.id, v))));
    this.registerCapabilityListener('heating_mode', (m) => this.changeMode(m));
  }

  get id() { return this.getData().id; }

  async changeMode(mode) { await this.show(await this.write(() => this.homey.app.bridge.setMode(this.id, mode))); }

  // While a change is on its way, the regular refresh must not put the old value back.
  async write(fn) {
    this.writing = (this.writing || 0) + 1;
    try { return await fn(); } finally { this.writing -= 1; }
  }

  async show(room) {
    if (this.writing) return;
    if (!room) { await this.setUnavailable('The Rehau box is not reachable'); return; }
    for (const [cap, v] of Object.entries(values(room))) if (this.getCapabilityValue(cap) !== v) await this.setCapabilityValue(cap, v);
    if (!this.getAvailable()) await this.setAvailable();
  }
};
