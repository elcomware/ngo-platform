import * as migration_20261204_084311_phase0_foundation from './20261204_084311_phase0_foundation';
import * as enquiry_limits from './20261204_085000_enquiry_limits';
import * as civicrm_read_permissions from './20261204_120000_civicrm_read_permissions';

export const migrations = [
  {
    up: migration_20261204_084311_phase0_foundation.up,
    down: migration_20261204_084311_phase0_foundation.down,
    name: '20261204_084311_phase0_foundation'
  },
  { up: enquiry_limits.up, down: enquiry_limits.down, name: '20261204_085000_enquiry_limits' },
  { up: civicrm_read_permissions.up, down: civicrm_read_permissions.down, name: '20261204_120000_civicrm_read_permissions' },
];
