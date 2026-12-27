'use strict';

const Homey = require('homey');

module.exports = class RoomDriver extends Homey.Driver {
  async onPairListDevices() {
    return (await this.homey.app.bridge.rooms()).map((r) => ({ name: r.name, data: { id: r.id } }));
  }
};
