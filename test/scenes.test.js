import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import { CONFIG, manifest, setup } from './helpers.js';

const declaration = manifest.scene_actions.find((a) => a.key === 'set_alarm_mode');

test('set_alarm_mode sends the command and returns the declared outputs', async () => {
  const { gladys, client, service } = setup();
  client.up();
  for (const [mode, keys] of [
    ['away', '12342'],
    ['home', '12343'],
    ['night', '123433'],
    ['disarm', '12341'],
  ]) {
    const outputs = await SCENE_ACTIONS.set_alarm_mode(gladys, { fields: { mode }, service });
    assert.deepEqual(outputs, { sent: true });
    assert.equal(client.sent.at(-1), keys);
  }
  for (const option of declaration.fields[0].options) {
    assert.ok(['disarm', 'home', 'away', 'night'].includes(option.value));
  }
  assert.deepEqual(
    declaration.outputs.map((o) => o.key),
    ['sent'],
  );
});

test('set_alarm_mode reports sent=false instead of throwing', async () => {
  const { gladys, client, service } = setup();
  assert.deepEqual(
    await SCENE_ACTIONS.set_alarm_mode(gladys, { fields: { mode: 'away' }, service }),
    { sent: false },
    'not connected',
  );
  client.up();
  assert.deepEqual(
    await SCENE_ACTIONS.set_alarm_mode(gladys, { fields: { mode: 'bogus' }, service }),
    { sent: false },
  );
});

test('the test_connection action explains the state of the link', async () => {
  const { gladys, client, service } = setup();
  const offline = await ACTIONS.test_connection(gladys, { service });
  assert.match(offline.en, /Not connected/);
  client.up();
  assert.match((await ACTIONS.test_connection(gladys, { service })).en, /^Connected/);
  const empty = setup({ ...CONFIG, host: '' });
  assert.match((await ACTIONS.test_connection(gladys, { service: empty.service })).en, /address/);
  for (const text of [offline, await ACTIONS.test_connection(gladys, { service })]) {
    assert.deepEqual(Object.keys(text), ['en', 'fr', 'de', 'es']);
  }
});
