// -----------------------------------------------------------------------------
// Integration configuration.
//
// Filled in by the user in Gladys from the `config_schema` of the manifest.
// This module provides the defaults and normalizes the received object, so the
// rest of the code never has to deal with `undefined` or with raw text lists.
// -----------------------------------------------------------------------------

export const PANEL_TYPES = { HONEYWELL: 'honeywell', DSC: 'dsc' };
export const ZONE_TYPES = ['opening', 'motion', 'presence'];

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  host: '',
  port: 10000, // ser2sock default port of the AlarmDecoder network interface
  panel_type: PANEL_TYPES.HONEYWELL,
  code: '',
  zones: '',
  relays: '',
};

const MAX_ZONE = 999;

function splitEntries(text) {
  return String(text ?? '')
    .split(/[\n,;]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

/**
 * Parse the zones text: `number=Name[:type]`, one per line or comma separated,
 * e.g. `1=Front door, 2=Hall:motion`. Invalid or duplicate entries are ignored.
 */
export function parseZones(text) {
  const zones = new Map();
  for (const entry of splitEntries(text)) {
    const match = entry.match(/^(\d{1,3})\s*(?:=\s*(.*))?$/);
    if (!match) continue;
    const number = Number(match[1]);
    if (number < 1 || number > MAX_ZONE || zones.has(number)) continue;
    let name = (match[2] ?? '').trim();
    let type = 'opening';
    const sep = name.lastIndexOf(':');
    if (
      sep !== -1 &&
      ZONE_TYPES.includes(
        name
          .slice(sep + 1)
          .trim()
          .toLowerCase(),
      )
    ) {
      type = name
        .slice(sep + 1)
        .trim()
        .toLowerCase();
      name = name.slice(0, sep).trim();
    }
    zones.set(number, { number, name: name || `Zone ${number}`, type });
  }
  return [...zones.values()];
}

/**
 * Parse the relays text: `address:channel=Name`, e.g. `12:1=Garage door`.
 */
export function parseRelays(text) {
  const relays = new Map();
  for (const entry of splitEntries(text)) {
    const match = entry.match(/^(\d{1,2})\s*:\s*(\d{1,2})\s*(?:=\s*(.*))?$/);
    if (!match) continue;
    const address = Number(match[1]);
    const channel = Number(match[2]);
    const key = `${address}-${channel}`;
    if (channel < 1 || relays.has(key)) continue;
    relays.set(key, {
      address,
      channel,
      name: (match[3] ?? '').trim() || `Relay ${address}:${channel}`,
    });
  }
  return [...relays.values()];
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const port = Number(raw.port ?? DEFAULT_CONFIG.port);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    host: String(raw.host ?? DEFAULT_CONFIG.host).trim(),
    port: Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_CONFIG.port,
    panel_type: raw.panel_type === PANEL_TYPES.DSC ? PANEL_TYPES.DSC : PANEL_TYPES.HONEYWELL,
    code: String(raw.code ?? '').trim(),
    zones: String(raw.zones ?? ''),
    relays: String(raw.relays ?? ''),
    zoneList: parseZones(raw.zones),
    relayList: parseRelays(raw.relays),
  };
}
