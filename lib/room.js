'use strict';

/** Bridge room -> Homey capability values. Unknown values are left out, so Homey keeps the last good one. */
module.exports = function values(room) {
  const out = {};
  if (Number.isFinite(room.temperature)) out.measure_temperature = room.temperature;
  const target = room.setpointHeating ?? room.setpointCooling;
  if (Number.isFinite(target)) out.target_temperature = target;
  const mode = room.mode === 'program_override' ? 'program' : room.mode;
  if (['normal', 'reduced', 'program', 'standby'].includes(mode)) out.heating_mode = mode;
  return out;
};
