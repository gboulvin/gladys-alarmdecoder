import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_TRIGGER_KEYS, TRIGGERS } from '../src/service.js';
import { zoneDeviceId } from '../src/devices/index.js';
import { CONFIG, flush, keypad, manifest, setup } from './helpers.js';

const READY = keypad([0, 7]);
const ARMED = keypad([1, 7]);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);
const events = (gladys, key) => gladys.fake.sceneEvents.filter((e) => e.key === key);

test('the service connects to the configured address', () => {
  const { client } = setup();
  assert.deepEqual(client.target, { host: '192.168.1.50', port: 10000 });
});

test('no host means no connection and a status message', async () => {
  const { client, service } = setup({ ...CONFIG, host: '' });
  assert.equal(client.target, null);
  assert.equal(service.connected, false);
});

test('changing only the code does not reconnect', () => {
  const { client, service } = setup();
  const target = client.target;
  service.configure({ ...CONFIG, code: '9999' });
  assert.strictEqual(client.target, target);
});

test('keypad lines publish the device states, changes only', async () => {
  const { gladys, client } = setup();
  client.up();
  client.line(READY);
  await flush();
  const first = gladys.fake.states.length;
  assert.ok(first > 0);
  client.line(READY);
  await flush();
  assert.equal(gladys.fake.states.length, first, 'unchanged states are not republished');
});

test('arming fires alarm_mode_changed with the new mode', async () => {
  const { gladys, client } = setup();
  client.up();
  client.line(READY);
  client.line(ARMED);
  await flush();
  const [event] = events(gladys, TRIGGERS.MODE_CHANGED);
  assert.deepEqual(event.data, { mode: 'away' });
});

test('an open zone fires zone_faulted with the zone device', async () => {
  const { gladys, client } = setup();
  client.up();
  client.line(READY);
  client.line(keypad([7], '008', 'FAULT 08 '));
  await flush();
  const [event] = events(gladys, TRIGGERS.ZONE_FAULTED);
  assert.deepEqual(event.data, {
    device: zoneDeviceId(gladys, 8),
    zone: 8,
    zone_name: 'Front door',
  });
});

test('the alarm, fire and power events fire once', async () => {
  const { gladys, client } = setup();
  client.up();
  client.line(ARMED);
  client.line(keypad([1, 7], '008', 'FAULT 08 '));
  client.line(keypad([1, 7, 10]));
  client.line(keypad([1, 7, 10]));
  client.line(keypad([1, 7, 10, 13]));
  client.line(keypad([1, 10, 13]));
  client.line(keypad([1, 10, 11, 13]));
  await flush();
  assert.deepEqual(
    events(gladys, TRIGGERS.ALARM).map((e) => e.data),
    [{ zone: 8, zone_name: 'Front door' }],
  );
  assert.equal(events(gladys, TRIGGERS.FIRE).length, 1);
  assert.deepEqual(
    events(gladys, TRIGGERS.POWER_TROUBLE).map((e) => e.data.issue),
    ['ac_lost', 'battery_low'],
  );
});

test('losing the link fires connection_lost and updates the widgets', async () => {
  const { gladys, client, changes } = setup();
  client.up();
  const before = changes();
  client.connected = false;
  client.emit('disconnected');
  await flush();
  assert.equal(events(gladys, TRIGGERS.CONNECTION_LOST).length, 1);
  assert.ok(changes() > before);
});

test('setMode types the keys, and refuses without a link', () => {
  const { client, service } = setup();
  assert.equal(service.setMode('away'), false, 'not connected');
  client.up();
  assert.equal(service.setMode('away'), true);
  assert.equal(service.setMode('disarmed'), true);
  assert.deepEqual(client.sent, ['12342', '12341']);
});

test('setMode refuses to disarm without a code', () => {
  const { client, service } = setup({ ...CONFIG, code: '' });
  client.up();
  assert.equal(service.setMode('disarmed'), false);
  assert.deepEqual(client.sent, []);
});

test('scene trigger data only carries keys the trigger declares', async () => {
  const { gladys, client } = setup();
  client.up();
  client.line(ARMED);
  client.line(keypad([1, 7], '008', 'FAULT 08 '));
  client.line(keypad([1, 7, 10, 13]));
  client.line(keypad([1, 10, 11, 13]));
  client.connected = false;
  client.emit('disconnected');
  await flush();
  assert.ok(gladys.fake.sceneEvents.length >= 5);
  for (const event of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === event.key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [key, value] of Object.entries(event.data ?? {})) {
      assert.ok(declared.includes(key), `${event.key}: data.${key} is not declared`);
      assert.ok(typeof value !== 'object', `${event.key}: data.${key} must be a primitive`);
    }
  }
});

test('every trigger key is fired by the service', () => {
  assert.deepEqual(SCENE_TRIGGER_KEYS.toSorted(), keysOf(manifest.scene_triggers).toSorted());
});
