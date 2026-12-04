import * as migration_20261204_084311_phase0_foundation from './20261204_084311_phase0_foundation';
import * as enquiry_limits from './20261204_085000_enquiry_limits';

export const migrations = [
  {
    up: migration_20261204_084311_phase0_foundation.up,
    down: migration_20261204_084311_phase0_foundation.down,
    name: '20261204_084311_phase0_foundation'
  },
  { up: enquiry_limits.up, down: enquiry_limits.down, name: '20261204_085000_enquiry_limits' },
];
