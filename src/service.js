// -----------------------------------------------------------------------------
// The service ties together the TCP link, the panel model, the device states,
// the scene events and the widget refreshes. index.js only wires it to the SDK.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { AlarmDecoderClient } from './connection.js';
import { PanelState } from './panel.js';
import { buildKeys, parseMessage } from './protocol.js';
import {
  buildDiscoveredDevices,
  collectStates,
  panelDeviceId,
  zoneDeviceId,
} from './devices/index.js';
import { TEXTS } from './i18n.js';
import { normalizeConfig } from './config.js';

const logger = createLogger({ name: 'service' });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const TRIGGERS = {
  MODE_CHANGED: 'alarm_mode_changed',
  ALARM: 'alarm_triggered',
  FIRE: 'fire_alarm',
  ZONE_FAULTED: 'zone_faulted',
  POWER_TROUBLE: 'power_trouble',
  CONNECTION_LOST: 'connection_lost',
};
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

const EXPIRY_CHECK_MS = 5_000;

export function createService(gladys, { client = new AlarmDecoderClient(), onChange } = {}) {
  let config = normalizeConfig();
  let panel = new PanelState();
  // Last value published per feature: only a change is sent to Gladys.
  const published = new Map();
  let expiryTimer = null;

  const zoneName = (number) =>
    config.zoneList.find((zone) => zone.number === number)?.name ?? `Zone ${number}`;

  async function publishStates() {
    const states = collectStates(gladys, config, panel).filter(
      (entry) => published.get(entry.device_feature_external_id) !== entry.state,
    );
    if (states.length === 0) return 0;
    await gladys.publishStates(states);
    for (const entry of states) published.set(entry.device_feature_external_id, entry.state);
    return states.length;
  }

  // One event per transition, flat primitive data, only declared keys.
  async function fire(key, data) {
    try {
      await gladys.publishSceneEvent(key, data);
    } catch (err) {
      logger.error(`Scene event ${key} failed`, err);
    }
  }

  async function handleChanges(changes) {
    for (const change of changes) {
      if (change.type === 'mode') {
        await fire(TRIGGERS.MODE_CHANGED, { mode: change.mode });
      } else if (change.type === 'alarm') {
        await fire(TRIGGERS.ALARM, {
          zone: change.zone,
          zone_name: change.zone ? zoneName(change.zone) : '',
        });
      } else if (change.type === 'fire') {
        await fire(TRIGGERS.FIRE, {});
      } else if (change.type === 'zone' && change.faulted) {
        const configured = config.zoneList.some((zone) => zone.number === change.zone);
        await fire(TRIGGERS.ZONE_FAULTED, {
          device: configured ? zoneDeviceId(gladys, change.zone) : panelDeviceId(gladys),
          zone: change.zone,
          zone_name: zoneName(change.zone),
        });
      } else if (change.type === 'ac_lost') {
        await fire(TRIGGERS.POWER_TROUBLE, { issue: 'ac_lost' });
      } else if (change.type === 'battery_low') {
        await fire(TRIGGERS.POWER_TROUBLE, { issue: 'battery_low' });
      }
    }
    // Also without any event: the first keypad line is a baseline whose states
    // were never published.
    const count = await publishStates().catch((err) => logger.error('publishStates failed', err));
    if (changes.length > 0 || count > 0) onChange?.();
  }

  client.on('line', (line) => {
    handleChanges(panel.apply(parseMessage(line))).catch((err) =>
      logger.error('Message handling failed', err),
    );
  });

  client.on('connected', () => {
    gladys.setConnectionStatus(true).catch(() => {});
    onChange?.();
  });

  client.on('disconnected', () => {
    gladys.setConnectionStatus(false, TEXTS.disconnected).catch(() => {});
    fire(TRIGGERS.CONNECTION_LOST, {}).catch(() => {});
    onChange?.();
  });

  function stop() {
    clearInterval(expiryTimer);
    expiryTimer = null;
    client.close();
  }

  return {
    get connected() {
      return client.connected;
    },
    get panel() {
      return panel;
    },
    get config() {
      return config;
    },

    /** Apply a (new) configuration: reconnect only when the target changed. */
    configure(raw) {
      const previous = config;
      config = normalizeConfig(raw);
      if (!config.host) {
        stop();
        gladys.setConnectionStatus(false, TEXTS.notConfigured).catch(() => {});
        return;
      }
      if (config.host !== previous.host || config.port !== previous.port || !client.target) {
        panel = new PanelState();
        published.clear();
        client.start(config.host, config.port);
      }
      if (!expiryTimer) {
        expiryTimer = setInterval(() => {
          handleChanges(panel.expireZones()).catch((err) => logger.error('expiry failed', err));
        }, EXPIRY_CHECK_MS);
        expiryTimer.unref?.();
      }
    },

    discoveredDevices() {
      return buildDiscoveredDevices(gladys, config);
    },

    /** (Re)publish every known state, e.g. after the devices were created. */
    async publishAll() {
      published.clear();
      await publishStates();
    },

    /**
     * Type the keys of a mode on the panel. Resolves false when nothing was
     * sent (no link, or the code the mode needs is missing).
     */
    setMode(mode) {
      const keys = buildKeys(config.panel_type, mode, config.code);
      if (keys === null || !client.connected) return false;
      logger.info(`Sending the "${mode}" command to the panel`); // never the keys
      return client.send(keys);
    },

    stop,
  };
}
