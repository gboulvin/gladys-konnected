// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults, normalizes the received
// object and parses the two zone lists, so the rest of the code never has to
// deal with `undefined` or with raw text.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  host: '',
  port: 80,
  auth_token: '',
  api: 'zones', // 'zones' (PUT /zone) | 'pins' (PUT /device, older firmware)
  sensors: '',
  switches: '',
  scan_interval: 5, // seconds between two reads of the panel
};

export const SENSOR_TYPES = ['door', 'window', 'motion', 'smoke', 'leak'];

const ZONE_ID = /^[A-Za-z0-9_]{1,16}$/;

/**
 * Parse "1:door, 2:motion, 5" into [{ zone: '1', type: 'door' }, ...].
 * A missing type means a door contact; an unknown one is ignored (the line is
 * dropped), as is a malformed zone id or a duplicate.
 * @param {string} text
 */
export function parseSensors(text) {
  const result = [];
  for (const entry of String(text ?? '').split(/[,;\n]/)) {
    const [zone, type = 'door'] = entry.split(':').map((part) => part.trim().toLowerCase());
    if (!ZONE_ID.test(zone ?? '') || !SENSOR_TYPES.includes(type)) continue;
    if (result.some((sensor) => sensor.zone === zone)) continue;
    result.push({ zone, type });
  }
  return result;
}

/**
 * Parse "out, alarm" into [{ zone: 'out' }, ...] (relay / siren outputs).
 * @param {string} text
 */
export function parseSwitches(text) {
  const result = [];
  for (const entry of String(text ?? '').split(/[,;\n]/)) {
    const zone = entry.trim().toLowerCase();
    if (!ZONE_ID.test(zone) || result.some((output) => output.zone === zone)) continue;
    result.push({ zone });
  }
  return result;
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const port = Number(raw.port ?? DEFAULT_CONFIG.port);
  const interval = Number(raw.scan_interval ?? DEFAULT_CONFIG.scan_interval);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    host: String(raw.host ?? '').trim(),
    port: Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_CONFIG.port,
    auth_token: String(raw.auth_token ?? '').trim(),
    api: raw.api === 'pins' ? 'pins' : 'zones',
    sensors: String(raw.sensors ?? ''),
    switches: String(raw.switches ?? ''),
    scan_interval: Number.isFinite(interval)
      ? Math.min(60, Math.max(2, interval))
      : DEFAULT_CONFIG.scan_interval,
  };
}
