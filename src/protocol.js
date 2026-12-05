// -----------------------------------------------------------------------------
// AlarmDecoder protocol (AD2USB / AD2PI / AD2SERIAL, network side, ser2sock).
//
// The device streams one text line per event. Two families matter here:
//   keypad  [1000000100000000----],008,[f7...],"FAULT 08 "
//   relay   !REL:12,01,1
// Everything else (!CONFIG, !VER, !EXP, !RFX, !LRR...) is ignored.
//
// Keypad bitfield, 0-based: 0 ready, 1 armed away, 2 armed home, 3 backlight,
// 4 programming, 5 beeps (0-7), 6 zone bypassed, 7 AC power, 8 chime,
// 9 alarm occurred, 10 alarm sounding, 11 battery low, 12 entry delay off,
// 13 fire, 14 system issue, 15 perimeter only.
// -----------------------------------------------------------------------------

import { PANEL_TYPES } from './config.js';

const KEYPAD = /^\[([01-]{5}[0-7][01-]{10}[^\]]*)\],(\d{3}),\[[0-9a-fA-F]*\],"(.*)"\s*$/;
const RELAY = /^!REL:(\d+),(\d+),([01])\s*$/;
const ZONE_TEXT = /^\s*(FAULT|CHECK|BYPAS)\s+(\d{1,3})/i;

export const MODES = { DISARMED: 'disarmed', HOME: 'home', AWAY: 'away', NIGHT: 'night' };

/**
 * Parse one line of the stream. Resolves `null` for lines that do not matter.
 */
export function parseMessage(line) {
  const text = String(line ?? '').trim();
  const relay = text.match(RELAY);
  if (relay) {
    return {
      type: 'relay',
      address: Number(relay[1]),
      channel: Number(relay[2]),
      on: relay[3] === '1',
    };
  }
  const keypad = text.match(KEYPAD);
  if (!keypad) return null;
  const bits = keypad[1];
  const flag = (index) => bits[index] === '1';
  const display = keypad[3];
  const zoneText = display.match(ZONE_TEXT);
  return {
    type: 'keypad',
    ready: flag(0),
    armedAway: flag(1),
    armedHome: flag(2),
    zoneBypassed: flag(6),
    acPower: flag(7),
    chime: flag(8),
    alarmOccurred: flag(9),
    alarmSounding: flag(10),
    batteryLow: flag(11),
    fire: flag(13),
    systemIssue: flag(14),
    display,
    // Only a FAULT line says "this zone is open now".
    faultZone: zoneText && zoneText[1].toUpperCase() === 'FAULT' ? Number(zoneText[2]) : null,
  };
}

/**
 * Keys to type on the virtual keypad for a mode, or `null` when the panel type
 * cannot do it (or the code is needed and missing). The result is secret
 * material: never log it.
 */
export function buildKeys(panelType, mode, code = '') {
  if (panelType === PANEL_TYPES.DSC) {
    // DSC: the special keys <S4> (stay) and <S5> (away); disarming is the code.
    if (mode === MODES.HOME) return '<S4>';
    if (mode === MODES.AWAY) return '<S5>';
    if (mode === MODES.DISARMED) return code ? code : null;
    return null;
  }
  if (mode === MODES.DISARMED) return code ? `${code}1` : null;
  if (mode === MODES.AWAY) return `${code}2`;
  if (mode === MODES.HOME) return `${code}3`;
  if (mode === MODES.NIGHT) return `${code}33`;
  return null;
}
