import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODES, buildKeys, parseMessage } from '../src/protocol.js';

const READY = '[1000000100000000----],000,[f7000000],"READY"';
const FAULT = '[0000000100000000----],008,[f7000000],"FAULT 08 "';

test('a ready keypad line is parsed', () => {
  const message = parseMessage(READY);
  assert.equal(message.type, 'keypad');
  assert.equal(message.ready, true);
  assert.equal(message.armedAway, false);
  assert.equal(message.acPower, true);
  assert.equal(message.faultZone, null);
});

test('a FAULT line gives the open zone', () => {
  assert.equal(parseMessage(FAULT).faultZone, 8);
  assert.equal(parseMessage(FAULT).ready, false);
});

test('a CHECK line is not an open zone', () => {
  const line = '[0000000100000000----],004,[f7000000],"CHECK 04 "';
  assert.equal(parseMessage(line).faultZone, null);
});

// Build a keypad line with the given 0-based bits set (see src/protocol.js).
const keypad = (...set) => {
  const bits = Array.from({ length: 16 }, (_, i) => (set.includes(i) ? '1' : '0')).join('');
  return `[${bits}----],000,[f7000000],"TEXT"`;
};

test('every bit of the keypad bitfield is read at its position', () => {
  const fields = {
    0: 'ready',
    1: 'armedAway',
    2: 'armedHome',
    6: 'zoneBypassed',
    7: 'acPower',
    8: 'chime',
    9: 'alarmOccurred',
    10: 'alarmSounding',
    11: 'batteryLow',
    13: 'fire',
    14: 'systemIssue',
  };
  for (const [bit, name] of Object.entries(fields)) {
    const message = parseMessage(keypad(Number(bit)));
    for (const other of Object.values(fields)) {
      assert.equal(message[other], other === name, `bit ${bit}: ${other}`);
    }
  }
});

test('a relay line is parsed', () => {
  assert.deepEqual(parseMessage('!REL:12,01,1'), {
    type: 'relay',
    address: 12,
    channel: 1,
    on: true,
  });
});

test('other lines are ignored', () => {
  assert.equal(parseMessage('!CONFIG>ADDRESS=18'), null);
  assert.equal(parseMessage(''), null);
  assert.equal(parseMessage(undefined), null);
});

test('Honeywell keys', () => {
  assert.equal(buildKeys('honeywell', MODES.AWAY, '1234'), '12342');
  assert.equal(buildKeys('honeywell', MODES.HOME, '1234'), '12343');
  assert.equal(buildKeys('honeywell', MODES.NIGHT, '1234'), '123433');
  assert.equal(buildKeys('honeywell', MODES.DISARMED, '1234'), '12341');
});

test('disarming needs a code', () => {
  assert.equal(buildKeys('honeywell', MODES.DISARMED, ''), null);
  assert.equal(buildKeys('dsc', MODES.DISARMED, ''), null);
});

test('DSC keys', () => {
  assert.equal(buildKeys('dsc', MODES.AWAY, '1234'), '<S5>');
  assert.equal(buildKeys('dsc', MODES.HOME, '1234'), '<S4>');
  assert.equal(buildKeys('dsc', MODES.DISARMED, '1234'), '1234');
  assert.equal(buildKeys('dsc', MODES.NIGHT, '1234'), null);
});
