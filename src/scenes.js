// -----------------------------------------------------------------------------
// Scene actions. Declared in the manifest `scene_actions`, keyed by that `key`.
// Scene TRIGGERS are fired by the service (src/service.js), from the panel.
//
// A failed command is reported through the `sent` output, never thrown: a scene
// action is not a condition, the scene author gates on the output.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { MODES } from './protocol.js';

const logger = createLogger({ name: 'scenes' });

const SETTABLE = {
  disarm: MODES.DISARMED,
  home: MODES.HOME,
  away: MODES.AWAY,
  night: MODES.NIGHT,
};

export const SCENE_ACTIONS = {
  async set_alarm_mode(gladys, { fields, service }) {
    const mode = SETTABLE[fields.mode];
    logger.info(`Scene action set_alarm_mode <- ${fields.mode}`);
    return { sent: mode !== undefined && service.setMode(mode) };
  },
};
