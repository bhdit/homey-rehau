'use strict';

const Homey = require('homey');
const Bridge = require('./lib/bridge');

const EVERY = 30 * 1000;

module.exports = class RehauApp extends Homey.App {
  async onInit() {
    this.bridge = new Bridge(() => ({
      url: this.homey.settings.get('url'), username: this.homey.settings.get('username'), password: this.homey.settings.get('password'),
    }));
    this.homey.settings.on('set', () => { this.bridge.token = null; });
    this.homey.flow.getActionCard('room_mode').registerRunListener(({ device, mode }) => device.changeMode(mode));
    this.homey.flow.getActionCard('home_level').registerRunListener(async ({ level }) => {
      await this.bridge.setHome(level);
      this.homey.setTimeout(() => this.refresh(), 5000);
    });
    this.homey.setInterval(() => this.refresh(), EVERY);
    this.homey.setTimeout(() => this.refresh(), 1000);
  }

  async refresh() {
    const devices = this.homey.drivers.getDriver('room').getDevices();
    if (!devices.length) return;
    try {
      const [rooms, system] = await Promise.all([this.bridge.rooms(), this.bridge.system()]);
      const byId = new Map(rooms.map((r) => [r.id, r]));
      for (const d of devices) await d.show(system.reachable ? byId.get(d.getData().id) : null).catch(this.error);
      this.misses = 0;
    } catch (e) {
      this.error('refresh:', e.message);
      this.misses = (this.misses || 0) + 1;
      if (this.misses >= 3) for (const d of devices) await d.show(null).catch(this.error); // one slow answer is not an outage
    }
  }
};
