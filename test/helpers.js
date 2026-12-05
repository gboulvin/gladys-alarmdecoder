import { EventEmitter } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/service.js';

export const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

export const CONFIG = {
  host: '192.168.1.50',
  port: 10000,
  panel_type: 'honeywell',
  code: '1234',
  zones: '8=Front door, 2=Hall:motion',
  relays: '12:1=Garage door',
};

// 0-based bits set, like the keypad bitfield (see src/protocol.js).
export const keypad = (set, zone = '000', text = 'X') =>
  `[${Array.from({ length: 16 }, (_, i) => (set.includes(i) ? '1' : '0')).join('')}----],${zone},[f7],"${text}"`;

/** A client that never touches the network. */
export class FakeClient extends EventEmitter {
  constructor() {
    super();
    this.connected = false;
    this.target = null;
    this.sent = [];
  }
  start(host, port) {
    this.target = { host, port };
  }
  send(keys) {
    if (!this.connected) return false;
    this.sent.push(keys);
    return true;
  }
  close() {
    this.connected = false;
  }
  up() {
    this.connected = true;
    this.emit('connected');
  }
  line(text) {
    this.emit('line', text);
  }
}

export const flush = () => new Promise((resolve) => setImmediate(resolve));

export function setup(config = CONFIG) {
  const gladys = createFakeGladys();
  const client = new FakeClient();
  let changes = 0;
  const service = createService(gladys, { client, onChange: () => (changes += 1) });
  service.configure(config);
  return { gladys, client, service, changes: () => changes };
}
