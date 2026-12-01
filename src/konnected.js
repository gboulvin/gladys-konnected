// -----------------------------------------------------------------------------
// Local HTTP client of a Konnected panel (Alarm Panel, Alarm Panel Pro or an
// ESP8266 board running the Konnected firmware). Everything stays on the LAN.
//
//   GET /status  -> { mac, sensors: [{ zone|pin, state }], actuators: [...] }
//   PUT /zone    <- { zone, state }   (zone-based firmware)
//   PUT /device  <- { pin, state }    (pin-based firmware)
//
// `state` is 1 for a triggered sensor (open contact, motion...) and 1 for an
// energized output.
// -----------------------------------------------------------------------------

const TIMEOUT_MS = 5000;
const HOST = /^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$/;

/** Base URL of the panel, or throws when the host is missing or malformed. */
export function baseUrl(config) {
  if (!HOST.test(config.host)) {
    throw new Error('The panel address is missing or invalid.');
  }
  return `http://${config.host}:${config.port}`;
}

async function request(config, method, path, body, fetchImpl) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (config.auth_token) headers.Authorization = `Bearer ${config.auth_token}`;
  const response = await fetchImpl(`${baseUrl(config)}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`The panel answered HTTP ${response.status}.`);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : {};
}

function toStates(items) {
  const states = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    const key = item?.zone ?? item?.pin;
    if (key === undefined || key === null) continue;
    states.set(String(key).toLowerCase(), Number(item.state) === 1 ? 1 : 0);
  }
  return states;
}

/** MAC address as a stable platform id: lowercase hex, no separator. */
export function normalizeMac(mac) {
  return String(mac ?? '')
    .toLowerCase()
    .replace(/[^a-f0-9]/g, '');
}

/**
 * Read the panel: its MAC and the state of its sensors and outputs. A bare
 * array (older firmware) is read as sensors.
 */
export async function getStatus(config, fetchImpl = fetch) {
  const body = await request(config, 'GET', '/status', undefined, fetchImpl);
  const bare = Array.isArray(body);
  return {
    mac: normalizeMac(bare ? '' : body.mac),
    sensors: toStates(bare ? body : body.sensors),
    actuators: toStates(bare ? [] : body.actuators),
  };
}

/** Switch an output on (1) or off (0). */
export async function setOutput(config, zone, state, fetchImpl = fetch) {
  const payload = config.api === 'pins' ? { pin: Number(zone) || zone, state } : { zone, state };
  await request(config, 'PUT', config.api === 'pins' ? '/device' : '/zone', payload, fetchImpl);
}
