// -----------------------------------------------------------------------------
// TCP link to the AlarmDecoder (ser2sock on the AD2PI / AD2USB host).
//
// Emits `line` (one text line), `connected` and `disconnected`. Reconnects by
// itself with a growing delay until `close()`. Local network only.
// -----------------------------------------------------------------------------

import net from 'node:net';
import { EventEmitter } from 'node:events';
import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'alarmdecoder' });

export const RECONNECT_MIN_MS = 1_000;
export const RECONNECT_MAX_MS = 60_000;
const MAX_LINE = 4096;

export class AlarmDecoderClient extends EventEmitter {
  constructor({ createSocket = (port, host) => net.createConnection({ port, host }) } = {}) {
    super();
    this.createSocket = createSocket;
    this.socket = null;
    this.connected = false;
    this.target = null;
    this.timer = null;
    this.delay = RECONNECT_MIN_MS;
    this.closed = true;
  }

  start(host, port) {
    this.close();
    this.closed = false;
    this.target = { host, port };
    this.delay = RECONNECT_MIN_MS;
    this.open();
  }

  open() {
    if (this.closed) return;
    const { host, port } = this.target;
    let buffer = '';
    const socket = this.createSocket(port, host);
    this.socket = socket;
    socket.setEncoding?.('utf8');
    socket.setKeepAlive?.(true, 30_000);
    socket.on('connect', () => {
      this.connected = true;
      this.delay = RECONNECT_MIN_MS;
      logger.info(`Connected to the AlarmDecoder at ${host}:${port}`);
      this.emit('connected');
    });
    socket.on('data', (chunk) => {
      buffer += chunk;
      let index = buffer.indexOf('\n');
      while (index !== -1) {
        const line = buffer.slice(0, index).trim();
        buffer = buffer.slice(index + 1);
        if (line) this.emit('line', line);
        index = buffer.indexOf('\n');
      }
      if (buffer.length > MAX_LINE) buffer = '';
    });
    socket.on('error', (err) => logger.warn(`AlarmDecoder link error: ${err.message}`));
    socket.on('close', () => {
      if (this.socket !== socket) return;
      this.socket = null;
      const wasConnected = this.connected;
      this.connected = false;
      if (wasConnected) this.emit('disconnected');
      if (this.closed) return;
      this.timer = setTimeout(() => this.open(), this.delay);
      this.timer.unref?.();
      this.delay = Math.min(this.delay * 2, RECONNECT_MAX_MS);
    });
  }

  /** Type keys on the virtual keypad. Resolves false when not connected. */
  send(keys) {
    if (!this.connected || !this.socket) return false;
    this.socket.write(keys);
    return true;
  }

  close() {
    this.closed = true;
    clearTimeout(this.timer);
    this.timer = null;
    const socket = this.socket;
    this.socket = null;
    const wasConnected = this.connected;
    this.connected = false;
    socket?.destroy();
    if (wasConnected) this.emit('disconnected');
  }
}
