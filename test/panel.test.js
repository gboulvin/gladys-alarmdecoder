import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PanelState, ZONE_TIMEOUT_MS } from '../src/panel.js';
import { parseMessage } from '../src/protocol.js';

const line = (bits, zone = '000', text = 'X') => `[${bits}----],${zone},[f7],"${text}"`;
// 0-based bits set, like the keypad bitfield (see src/protocol.js).
const bits = (...set) =>
  Array.from({ length: 16 }, (_, i) => (set.includes(i) ? '1' : '0')).join('');
const READY = line('1000000100000000');
const FAULT_8 = line('0000000100000000', '008', 'FAULT 08 ');
const AWAY = line('0100000100000000', '000', 'ARMED');
const HOME = line('0010000100000000', '000', 'STAY');
const SOUNDING = line(bits(1, 7, 10), '000', 'ALARM');
const ARMED_FAULT_8 = line(bits(1, 7), '008', 'FAULT 08 ');
const apply = (panel, text, now) => panel.apply(parseMessage(text), now);
const types = (changes) => changes.map((c) => c.type);

test('the first line is a baseline: no event, state known', () => {
  const panel = new PanelState();
  assert.deepEqual(apply(panel, READY), []);
  assert.equal(panel.known, true);
  assert.equal(panel.ready, true);
  assert.equal(panel.mode, 'disarmed');
});

test('arming and disarming report the mode', () => {
  const panel = new PanelState();
  apply(panel, READY);
  assert.deepEqual(apply(panel, AWAY), [{ type: 'mode', mode: 'away', previous: 'disarmed' }]);
  assert.deepEqual(apply(panel, AWAY), [], 'no change, no event');
  assert.equal(apply(panel, HOME)[0].mode, 'home');
  assert.equal(apply(panel, READY)[0].mode, 'disarmed');
});

test('a FAULT line opens a zone once, a ready panel closes it', () => {
  const panel = new PanelState();
  apply(panel, READY);
  assert.deepEqual(apply(panel, FAULT_8), [{ type: 'zone', zone: 8, faulted: true }]);
  assert.deepEqual(apply(panel, FAULT_8), [], 'repeated line, same zone');
  assert.equal(panel.isFaulted(8), true);
  assert.deepEqual(apply(panel, READY), [{ type: 'zone', zone: 8, faulted: false }]);
  assert.equal(panel.isFaulted(8), false);
});

test('a zone not seen for 30 s is closed again', () => {
  const panel = new PanelState();
  apply(panel, READY, 0);
  apply(panel, FAULT_8, 1000);
  assert.deepEqual(panel.expireZones(1000 + ZONE_TIMEOUT_MS - 1), []);
  assert.deepEqual(panel.expireZones(1000 + ZONE_TIMEOUT_MS), [
    { type: 'zone', zone: 8, faulted: false },
  ]);
});

test('the alarm event fires on the transition and names the last open zone', () => {
  const panel = new PanelState();
  apply(panel, AWAY);
  apply(panel, ARMED_FAULT_8);
  const changes = apply(panel, SOUNDING);
  assert.deepEqual(changes, [{ type: 'alarm', zone: 8 }]);
  assert.deepEqual(apply(panel, SOUNDING), [], 'still sounding: no new event');
});

test('fire, AC loss and low battery fire once', () => {
  const panel = new PanelState();
  apply(panel, READY);
  assert.deepEqual(types(apply(panel, line(bits(0)))), ['ac_lost']);
  assert.deepEqual(types(apply(panel, line(bits(0, 7, 11)))), ['battery_low']);
  assert.deepEqual(types(apply(panel, line(bits(0, 7, 11, 13)))), ['fire']);
  assert.deepEqual(apply(panel, line(bits(0, 7, 11, 13))), []);
});

test('relays are tracked from their first report', () => {
  const panel = new PanelState();
  assert.deepEqual(apply(panel, '!REL:12,01,1'), [
    { type: 'relay', address: 12, channel: 1, on: true },
  ]);
  assert.deepEqual(apply(panel, '!REL:12,01,1'), []);
  assert.equal(apply(panel, '!REL:12,01,0')[0].on, false);
  assert.equal(panel.known, false, 'a relay line does not say anything about the keypad');
});

test('an unparsed line changes nothing', () => {
  assert.deepEqual(new PanelState().apply(null), []);
});
