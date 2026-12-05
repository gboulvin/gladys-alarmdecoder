// Manifest `actions`: buttons of the Configuration screen. Keyed by action key.

import { TEXTS } from './i18n.js';

export const ACTIONS = {
  // Reports the state of the link to the AlarmDecoder.
  async test_connection(gladys, { service }) {
    if (!service.config.host) return TEXTS.notConfigured;
    return service.connected ? TEXTS.connected : TEXTS.disconnected;
  },
};
