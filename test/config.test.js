import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig, parseRelays, parseZones } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  const config = normalizeConfig();
  assert.equal(config.port, DEFAULT_CONFIG.port);
  assert.equal(config.panel_type, 'honeywell');
  assert.deepEqual(config.zoneList, []);
  assert.deepEqual(config.relayList, []);
});

test('normalizeConfig coerces and sanitizes the form values', () => {
  const config = normalizeConfig({ host: ' 10.0.0.5 ', port: '10001', panel_type: 'dsc' });
  assert.equal(config.host, '10.0.0.5');
  assert.equal(config.port, 10001);
  assert.equal(config.panel_type, 'dsc');
  assert.equal(normalizeConfig({ port: 'abc' }).port, 10000);
  assert.equal(normalizeConfig({ port: 70000 }).port, 10000);
  assert.equal(normalizeConfig({ panel_type: 'other' }).panel_type, 'honeywell');
});

test('parseZones reads number=name:type entries', () => {
  const zones = parseZones('1=Front door, 2=Hall:motion\n3\n4=Kitchen: window');
  assert.deepEqual(zones, [
    { number: 1, name: 'Front door', type: 'opening' },
    { number: 2, name: 'Hall', type: 'motion' },
    { number: 3, name: 'Zone 3', type: 'opening' },
    { number: 4, name: 'Kitchen: window', type: 'opening' },
  ]);
});

test('parseZones drops invalid and duplicate entries', () => {
  assert.deepEqual(
    parseZones('0=No, 1000=No, abc, 5=A, 5=B').map((z) => z.name),
    ['A'],
  );
});

test('parseRelays reads address:channel=name entries', () => {
  assert.deepEqual(parseRelays('12:1=Garage door, 12:2, x:1, 12:1=Dup'), [
    { address: 12, channel: 1, name: 'Garage door' },
    { address: 12, channel: 2, name: 'Relay 12:2' },
  ]);
});
