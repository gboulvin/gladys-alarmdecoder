// -----------------------------------------------------------------------------
// Devices: the panel itself, one device per configured zone, one per relay.
//
// All of them are READ-ONLY: the panel reports, it is not driven by a toggle.
// Arming and disarming go through the scene action and the dashboard widget,
// so a blanket "turn everything off" can never disarm the house by accident.
//
// External ids are forever: the panel is `panel`, a zone is `zone-<number>`, a
// relay is `relay-<address>-<channel>`. Renaming a zone in the config never
// changes its id; only its number does.
// -----------------------------------------------------------------------------

import { DEVICE_FEATURE_CATEGORIES, DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';

export const PANEL_PLATFORM_ID = 'panel';

export const PANEL_FEATURES = {
  ARMED_AWAY: 'armed-away',
  ARMED_HOME: 'armed-home',
  READY: 'ready',
  ALARM: 'alarm',
  FIRE: 'fire',
  AC_POWER: 'ac-power',
  BATTERY_LOW: 'battery-low',
  CHIME: 'chime',
};

const ZONE_CATEGORIES = {
  opening: DEVICE_FEATURE_CATEGORIES.OPENING_SENSOR,
  motion: DEVICE_FEATURE_CATEGORIES.MOTION_SENSOR,
  presence: DEVICE_FEATURE_CATEGORIES.PRESENCE_SENSOR,
};

// Every feature carries name, min, max, read_only and has_feedback: Gladys
// stores them NOT NULL.
function binary(externalId, name, category, type) {
  return {
    name,
    external_id: externalId,
    category,
    type,
    min: 0,
    max: 1,
    read_only: true,
    has_feedback: false,
    keep_history: true,
  };
}

const zonePlatformId = (number) => `zone-${number}`;
const relayPlatformId = (relay) => `relay-${relay.address}-${relay.channel}`;

export function panelDeviceId(gladys) {
  return gladys.externalIds('panel', PANEL_PLATFORM_ID).device;
}
export function zoneDeviceId(gladys, number) {
  return gladys.externalIds('zone', zonePlatformId(number)).device;
}
export function relayDeviceId(gladys, relay) {
  return gladys.externalIds('relay', relayPlatformId(relay)).device;
}
export function panelFeatureId(gladys, key) {
  return gladys.externalIds('panel', PANEL_PLATFORM_ID).feature(key);
}
export function zoneFeatureId(gladys, number) {
  return gladys.externalIds('zone', zonePlatformId(number)).feature('fault');
}
export function relayFeatureId(gladys, relay) {
  return gladys.externalIds('relay', relayPlatformId(relay)).feature('state');
}

function buildPanel(gladys) {
  const f = (key) => panelFeatureId(gladys, key);
  const { SWITCH, SIREN, BATTERY_LOW } = DEVICE_FEATURE_CATEGORIES;
  const sw = DEVICE_FEATURE_TYPES.SWITCH.BINARY;
  return {
    name: 'AlarmDecoder panel',
    external_id: panelDeviceId(gladys),
    features: [
      binary(f(PANEL_FEATURES.ARMED_AWAY), 'Armed away', SWITCH, sw),
      binary(f(PANEL_FEATURES.ARMED_HOME), 'Armed home', SWITCH, sw),
      binary(f(PANEL_FEATURES.READY), 'Ready to arm', SWITCH, sw),
      binary(f(PANEL_FEATURES.ALARM), 'Alarm sounding', SIREN, DEVICE_FEATURE_TYPES.SIREN.BINARY),
      binary(f(PANEL_FEATURES.FIRE), 'Fire alarm', SWITCH, sw),
      binary(f(PANEL_FEATURES.AC_POWER), 'AC power', SWITCH, sw),
      binary(
        f(PANEL_FEATURES.BATTERY_LOW),
        'Battery low',
        BATTERY_LOW,
        DEVICE_FEATURE_TYPES.BATTERY_LOW.BINARY,
      ),
      binary(f(PANEL_FEATURES.CHIME), 'Chime', SWITCH, sw),
    ],
  };
}

/**
 * Discovery payload: the panel, the configured zones and the configured relays.
 */
export function buildDiscoveredDevices(gladys, config) {
  const zones = (config.zoneList ?? []).map((zone) => ({
    name: zone.name,
    external_id: zoneDeviceId(gladys, zone.number),
    features: [
      binary(
        zoneFeatureId(gladys, zone.number),
        'Open',
        ZONE_CATEGORIES[zone.type],
        DEVICE_FEATURE_TYPES.SENSOR.BINARY,
      ),
    ],
  }));
  const relays = (config.relayList ?? []).map((relay) => ({
    name: relay.name,
    external_id: relayDeviceId(gladys, relay),
    features: [
      binary(
        relayFeatureId(gladys, relay),
        'On',
        DEVICE_FEATURE_CATEGORIES.SWITCH,
        DEVICE_FEATURE_TYPES.SWITCH.BINARY,
      ),
    ],
  }));
  return [buildPanel(gladys), ...zones, ...relays];
}

/**
 * The value of every feature, from the panel model. A relay is left out until
 * the panel reported it once (an unknown state is not "off").
 * @returns {import('@gladysassistant/integration-sdk').DeviceState[]}
 */
export function collectStates(gladys, config, panel) {
  const bit = (value) => (value ? 1 : 0);
  const states = [];
  const push = (externalId, value) =>
    states.push({ device_feature_external_id: externalId, state: bit(value) });
  if (panel.known) {
    const f = (key) => panelFeatureId(gladys, key);
    push(f(PANEL_FEATURES.ARMED_AWAY), panel.armedAway);
    push(f(PANEL_FEATURES.ARMED_HOME), panel.armedHome);
    push(f(PANEL_FEATURES.READY), panel.ready);
    push(f(PANEL_FEATURES.ALARM), panel.alarmSounding);
    push(f(PANEL_FEATURES.FIRE), panel.fire);
    push(f(PANEL_FEATURES.AC_POWER), panel.acPower);
    push(f(PANEL_FEATURES.BATTERY_LOW), panel.batteryLow);
    push(f(PANEL_FEATURES.CHIME), panel.chime);
    for (const zone of config.zoneList ?? []) {
      push(zoneFeatureId(gladys, zone.number), panel.isFaulted(zone.number));
    }
  }
  for (const relay of config.relayList ?? []) {
    const value = panel.relays.get(`${relay.address}-${relay.channel}`);
    if (value !== undefined) push(relayFeatureId(gladys, relay), value);
  }
  return states;
}
