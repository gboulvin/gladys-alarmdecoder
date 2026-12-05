// -----------------------------------------------------------------------------
// Dashboard widget: the state of the alarm at a glance, with optional
// arm/disarm shortcuts (off by default: a dashboard can hang on a wall).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { TEXTS } from './i18n.js';
import { MODES } from './protocol.js';

const logger = createLogger({ name: 'widgets' });

export const ALARM_STATUS_WIDGET = 'alarm_status';

// Keys of the `button` actions of the content.
const BUTTONS = { ARM_AWAY: 'arm_away', ARM_HOME: 'arm_home', DISARM: 'disarm' };
const BUTTON_MODES = {
  [BUTTONS.ARM_AWAY]: MODES.AWAY,
  [BUTTONS.ARM_HOME]: MODES.HOME,
  [BUTTONS.DISARM]: MODES.DISARMED,
};

function modeRow(panel) {
  if (!panel.known) return { value: TEXTS.unknown, color: WIDGET_COLORS.NEUTRAL };
  if (panel.mode === MODES.AWAY) return { value: TEXTS.armedAway, color: WIDGET_COLORS.PRIMARY };
  if (panel.mode === MODES.HOME) return { value: TEXTS.armedHome, color: WIDGET_COLORS.INFO };
  return { value: TEXTS.disarmed, color: WIDGET_COLORS.SUCCESS };
}

function powerRow(panel) {
  if (!panel.acPower) return { value: TEXTS.acLost, color: WIDGET_COLORS.WARNING };
  if (panel.batteryLow) return { value: TEXTS.batteryLow, color: WIDGET_COLORS.WARNING };
  return { value: TEXTS.ok, color: WIDGET_COLORS.SUCCESS };
}

export const WIDGETS = {
  [ALARM_STATUS_WIDGET]: {
    async get(gladys, { settings = {}, service }) {
      const { panel } = service;
      const items = [
        {
          label: TEXTS.connection,
          icon: 'wifi',
          value: service.connected ? TEXTS.online : TEXTS.offline,
          color: service.connected ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
        },
        { label: TEXTS.mode, icon: 'shield', ...modeRow(panel) },
        {
          label: TEXTS.ready,
          icon: 'check-circle',
          value: panel.ready ? TEXTS.yes : TEXTS.no,
          color: panel.ready ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
        },
        {
          label: TEXTS.alarm,
          icon: 'bell',
          value: panel.alarmSounding ? TEXTS.sounding : TEXTS.ok,
          color: panel.alarmSounding ? WIDGET_COLORS.DANGER : WIDGET_COLORS.SUCCESS,
        },
        {
          label: TEXTS.fire,
          icon: 'alert-triangle',
          value: panel.fire ? TEXTS.fireOn : TEXTS.ok,
          color: panel.fire ? WIDGET_COLORS.DANGER : WIDGET_COLORS.SUCCESS,
        },
        { label: TEXTS.power, icon: 'zap', ...powerRow(panel) },
        {
          label: TEXTS.openZones,
          icon: 'door-open',
          value: panel.faults.size,
          color: panel.faults.size > 0 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
        },
      ];
      const components = [{ type: 'status', items }];
      if (settings.controls === true) {
        const button = (key, label, style) => ({
          type: 'button',
          label,
          style,
          action: { key },
        });
        components.push(
          button(BUTTONS.ARM_AWAY, TEXTS.armAway, 'primary'),
          button(BUTTONS.ARM_HOME, TEXTS.armHome, 'secondary'),
          button(BUTTONS.DISARM, TEXTS.disarm, 'danger'),
        );
      }
      // The service nudges the widget on every change: the TTL is a safety net.
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, settings = {}, service }) {
      logger.info(`onWidgetAction <- ${ALARM_STATUS_WIDGET}.${actionKey}`);
      const mode = BUTTON_MODES[actionKey];
      if (mode === undefined) throw new Error(`Unknown widget action: ${actionKey}`);
      // The buttons only exist when the instance enables them.
      if (settings.controls !== true) throw new Error('Controls are disabled for this widget');
      if (!service.setMode(mode)) throw new Error('Command refused');
      return TEXTS.commandSent;
    },
  },
};

/**
 * Ask the core to re-pull the widgets now instead of waiting for the TTL
 * (fire-and-forget, rate-limited core-side, dropped while disconnected).
 */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
