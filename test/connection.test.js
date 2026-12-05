import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { AlarmDecoderClient, RECONNECT_MAX_MS, RECONNECT_MIN_MS } from '../src/connection.js';

class FakeSocket extends EventEmitter {
  constructor() {
    super();
    this.written = [];
    this.destroyed = false;
  }
  write(data) {
    this.written.push(data);
  }
  destroy() {
    this.destroyed = true;
    this.emit('close');
  }
}

function setup() {
  const sockets = [];
  const client = new AlarmDecoderClient({
    createSocket: (port, host) => {
      const socket = new FakeSocket();
      socket.args = { port, host };
      sockets.push(socket);
      return socket;
    },
  });
  return { client, sockets };
}

test('lines are split on newlines, even across chunks', () => {
  const { client, sockets } = setup();
  const lines = [];
  client.on('line', (line) => lines.push(line));
  client.start('host', 10000);
  assert.deepEqual(sockets[0].args, { port: 10000, host: 'host' });
  sockets[0].emit('connect');
  sockets[0].emit('data', 'one\r\ntw');
  sockets[0].emit('data', 'o\r\n\r\nthree\n');
  assert.deepEqual(lines, ['one', 'two', 'three']);
  client.close();
});

test('send writes only when connected', () => {
  const { client, sockets } = setup();
  client.start('host', 1);
  assert.equal(client.send('12342'), false);
  sockets[0].emit('connect');
  assert.equal(client.send('12342'), true);
  assert.deepEqual(sockets[0].written, ['12342']);
  client.close();
});

test('it reconnects with a growing delay, and stops on close', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { client, sockets } = setup();
  const seen = [];
  client.on('disconnected', () => seen.push('down'));
  client.start('host', 1);
  sockets[0].emit('connect');
  sockets[0].emit('close');
  assert.deepEqual(seen, ['down']);
  t.mock.timers.tick(RECONNECT_MIN_MS);
  assert.equal(sockets.length, 2);
  // Never connected: no 'disconnected', and the next delay doubles.
  sockets[1].emit('close');
  t.mock.timers.tick(RECONNECT_MIN_MS);
  assert.equal(sockets.length, 2);
  t.mock.timers.tick(RECONNECT_MIN_MS);
  assert.equal(sockets.length, 3);
  client.close();
  t.mock.timers.tick(RECONNECT_MAX_MS * 2);
  assert.equal(sockets.length, 3);
  assert.ok(sockets[2].destroyed);
});

test('a socket error does not throw', () => {
  const { client, sockets } = setup();
  client.start('host', 1);
  assert.doesNotThrow(() => sockets[0].emit('error', new Error('refused')));
  client.close();
});
