// -----------------------------------------------------------------------------
// In-memory model of the alarm panel, fed by the parsed messages.
//
// `apply()` and `expireZones()` return the list of CHANGES they caused: the
// service turns them into scene events and device states. No I/O here.
// -----------------------------------------------------------------------------

import { MODES } from './protocol.js';

// A FAULT line is repeated while the zone stays open (the keypad cycles over
// the open zones). A zone not seen for this long is closed again.
export const ZONE_TIMEOUT_MS = 30_000;

export class PanelState {
  constructor() {
    this.known = false; // true once a keypad line was received
    this.ready = false;
    this.armedAway = false;
    this.armedHome = false;
    this.acPower = true;
    this.batteryLow = false;
    this.alarmSounding = false;
    this.fire = false;
    this.chime = false;
    this.systemIssue = false;
    this.lastZone = 0; // last zone seen open, the likely cause of an alarm
    this.faults = new Map(); // zone number -> last time seen (ms)
    this.relays = new Map(); // "address-channel" -> boolean
  }

  get mode() {
    if (this.armedAway) return MODES.AWAY;
    if (this.armedHome) return MODES.HOME;
    return MODES.DISARMED;
  }

  isFaulted(zone) {
    return this.faults.has(zone);
  }

  apply(message, now = Date.now()) {
    const changes = [];
    if (!message) return changes;
    if (message.type === 'relay') {
      const key = `${message.address}-${message.channel}`;
      if (this.relays.get(key) !== message.on) {
        this.relays.set(key, message.on);
        changes.push({
          type: 'relay',
          address: message.address,
          channel: message.channel,
          on: message.on,
        });
      }
      return changes;
    }
    const previousMode = this.mode;
    const first = !this.known;
    this.known = true;

    if (message.faultZone !== null) {
      this.lastZone = message.faultZone;
      if (!this.faults.has(message.faultZone)) {
        changes.push({ type: 'zone', zone: message.faultZone, faulted: true });
      }
      this.faults.set(message.faultZone, now);
    }
    if (message.ready) {
      // A ready panel has no open zone.
      for (const zone of this.faults.keys()) {
        changes.push({ type: 'zone', zone, faulted: false });
      }
      this.faults.clear();
    }

    this.ready = message.ready;
    this.armedAway = message.armedAway;
    this.armedHome = message.armedHome;
    this.chime = message.chime;
    this.systemIssue = message.systemIssue;

    if (this.mode !== previousMode) {
      changes.push({ type: 'mode', mode: this.mode, previous: previousMode });
    }
    // Events fire on a transition only; the first line is a baseline, not news.
    if (!first && this.alarmSounding !== message.alarmSounding && message.alarmSounding) {
      changes.push({ type: 'alarm', zone: this.lastZone });
    }
    if (!first && !this.fire && message.fire) changes.push({ type: 'fire' });
    if (!first && this.acPower && !message.acPower) changes.push({ type: 'ac_lost' });
    if (!first && !this.batteryLow && message.batteryLow) changes.push({ type: 'battery_low' });
    this.alarmSounding = message.alarmSounding;
    this.fire = message.fire;
    this.acPower = message.acPower;
    this.batteryLow = message.batteryLow;
    return changes;
  }

  expireZones(now = Date.now()) {
    const changes = [];
    for (const [zone, seen] of this.faults) {
      if (now - seen >= ZONE_TIMEOUT_MS) {
        this.faults.delete(zone);
        changes.push({ type: 'zone', zone, faulted: false });
      }
    }
    return changes;
  }
}
