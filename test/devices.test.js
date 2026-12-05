import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { PanelState } from '../src/panel.js';
import { normalizeConfig } from '../src/config.js';
import {
  buildDiscoveredDevices,
  collectStates,
  relayDeviceId,
  zoneDeviceId,
} from '../src/devices/index.js';
import { CONFIG } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig(CONFIG);

test('discovery holds the panel, the zones and the relays', () => {
  const devices = buildDiscoveredDevices(gladys, config);
  assert.deepEqual(
    devices.map((d) => d.name),
    ['AlarmDecoder panel', 'Front door', 'Hall', 'Garage door'],
  );
});

test('Gladys accepts the discovery payload', async () => {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 4);
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min`);
      assert.ok(Number.isFinite(feature.max), `${where}: max`);
      assert.ok(feature.min <= feature.max, `${where}: range`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('external ids are unique and built from the platform ids', () => {
  const devices = buildDiscoveredDevices(gladys, config);
  const ids = devices.flatMap((d) => [d.external_id, ...d.features.map((f) => f.external_id)]);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(devices[1].external_id, zoneDeviceId(gladys, 8));
  assert.equal(devices[3].external_id, relayDeviceId(gladys, config.relayList[0]));
});

test('renaming a zone keeps its external id', () => {
  const before = buildDiscoveredDevices(gladys, normalizeConfig({ zones: '8=Door' }))[1];
  const after = buildDiscoveredDevices(gladys, normalizeConfig({ zones: '8=Main entrance' }))[1];
  assert.equal(before.external_id, after.external_id);
});

test('a zone type picks the feature category', () => {
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices[1].features[0].category, 'opening-sensor');
  assert.equal(devices[2].features[0].category, 'motion-sensor');
});

test('nothing is published before the panel spoke, except known relays', () => {
  const panel = new PanelState();
  assert.deepEqual(collectStates(gladys, config, panel), []);
  panel.relays.set('12-1', false);
  assert.equal(collectStates(gladys, config, panel).length, 1);
});

test('states follow the panel model', () => {
  const panel = new PanelState();
  panel.known = true;
  panel.armedAway = true;
  panel.acPower = true;
  panel.faults.set(8, 0);
  const states = collectStates(gladys, config, panel);
  const value = (externalId) =>
    states.find((s) => s.device_feature_external_id === externalId).state;
  assert.equal(value(`${zoneDeviceId(gladys, 8)}:fault`), 1);
  assert.equal(value(`${zoneDeviceId(gladys, 2)}:fault`), 0);
  assert.equal(value(`${buildDiscoveredDevices(gladys, config)[0].external_id}:armed-away`), 1);
});
