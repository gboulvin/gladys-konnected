// -----------------------------------------------------------------------------
// The Konnected panel as seen by Gladys: the devices built from the config, and
// a monitor that reads the panel at a short interval, publishes the changed
// states and fires the scene triggers.
//
// A wired sensor must react within seconds, which Gladys' own poll (once a
// minute) cannot do: the monitor owns the loop, started on connection and
// stopped on disconnection (see index.js).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
} from '@gladysassistant/integration-sdk';
import { parseSensors, parseSwitches } from './config.js';
import { getStatus, setOutput } from './konnected.js';

const logger = createLogger({ name: 'panel' });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const ZONE_TRIGGERED_TRIGGER = 'zone_triggered';
export const ZONE_RESTORED_TRIGGER = 'zone_restored';
export const PANEL_UNREACHABLE_TRIGGER = 'panel_unreachable';
export const SCENE_TRIGGER_KEYS = [
  ZONE_TRIGGERED_TRIGGER,
  ZONE_RESTORED_TRIGGER,
  PANEL_UNREACHABLE_TRIGGER,
];

const SENSOR_DEVICE_TYPE = 'sensor';
const OUTPUT_DEVICE_TYPE = 'output';
const FEATURE = { STATE: 'state', ON_OFF: 'on-off' };

const CATEGORY_BY_TYPE = {
  door: DEVICE_FEATURE_CATEGORIES.OPENING_SENSOR,
  window: DEVICE_FEATURE_CATEGORIES.OPENING_SENSOR,
  motion: DEVICE_FEATURE_CATEGORIES.MOTION_SENSOR,
  smoke: DEVICE_FEATURE_CATEGORIES.SMOKE_SENSOR,
  leak: DEVICE_FEATURE_CATEGORIES.LEAK_SENSOR,
};

const platformId = (mac, zone) => `${mac}-${zone}`;

/**
 * Every device the config describes, once the panel MAC is known. The MAC is
 * the platform id: the zone number alone would collide between two panels.
 * Each entry: { kind: 'sensor' | 'output', zone, type?, ids, device }.
 */
export function listEntries(gladys, config, mac) {
  if (!mac) return [];
  const sensors = parseSensors(config.sensors).map(({ zone, type }) => {
    const ids = gladys.externalIds(SENSOR_DEVICE_TYPE, platformId(mac, zone));
    return {
      kind: 'sensor',
      zone,
      type,
      ids,
      device: {
        name: `Konnected zone ${zone} (${type})`,
        external_id: ids.device,
        features: [
          {
            name: `Zone ${zone}`,
            external_id: ids.feature(FEATURE.STATE),
            category: CATEGORY_BY_TYPE[type],
            type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
            min: 0,
            max: 1,
            read_only: true,
            has_feedback: false,
            keep_history: true,
          },
        ],
      },
    };
  });
  const outputs = parseSwitches(config.switches).map(({ zone }) => {
    const ids = gladys.externalIds(OUTPUT_DEVICE_TYPE, platformId(mac, zone));
    return {
      kind: 'output',
      zone,
      ids,
      device: {
        name: `Konnected output ${zone}`,
        external_id: ids.device,
        features: [
          {
            name: `Output ${zone}`,
            external_id: ids.feature(FEATURE.ON_OFF),
            category: DEVICE_FEATURE_CATEGORIES.SWITCH,
            type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
            min: 0,
            max: 1,
            read_only: false,
            has_feedback: true,
            keep_history: true,
          },
        ],
      },
    };
  });
  return [...sensors, ...outputs];
}

export class Panel {
  /**
   * @param {object} gladys the SDK instance (or the fake)
   * @param {{ fetchImpl?: typeof fetch }} [options]
   */
  constructor(gladys, { fetchImpl = fetch } = {}) {
    this.gladys = gladys;
    this.fetchImpl = fetchImpl;
    this.config = null;
    this.mac = '';
    this.online = null; // null until the first read
    this.sensors = new Map();
    this.actuators = new Map();
    this.timer = null;
    this.running = false;
  }

  setConfig(config) {
    this.config = config;
  }

  entries() {
    return listEntries(this.gladys, this.config, this.mac);
  }

  /** The entry owning a device external_id, or undefined. */
  findEntry(externalId) {
    return this.entries().find((entry) => entry.device.external_id === externalId);
  }

  /** Zones currently triggered (sensors configured and reading 1). */
  triggeredZones() {
    return parseSensors(this.config.sensors).filter(({ zone }) => this.sensors.get(zone) === 1);
  }

  /**
   * Read the panel once: publish what changed, fire the triggers. Never
   * throws: an unreachable panel flips the status and fires its trigger once.
   * Resolves true when the panel answered.
   */
  async refresh() {
    let status;
    try {
      status = await getStatus(this.config, this.fetchImpl);
    } catch (err) {
      logger.warn(`Panel read failed: ${err.message}`);
      await this.#setOnline(false);
      return false;
    }
    const previous = this.sensors;
    const macChanged = status.mac && status.mac !== this.mac;
    if (status.mac) this.mac = status.mac;
    this.sensors = status.sensors;
    this.actuators = status.actuators;
    await this.#setOnline(true);
    if (macChanged) await this.#publishDevices();
    await this.#publish(previous);
    return true;
  }

  async #setOnline(online) {
    const wasOnline = this.online;
    this.online = online;
    if (wasOnline === online) return;
    try {
      await this.gladys.setConnectionStatus(
        online,
        online
          ? undefined
          : {
              en: 'The panel does not answer, check its address.',
              fr: 'Le panneau ne répond pas, vérifiez son adresse.',
              de: 'Die Zentrale antwortet nicht, prüfen Sie die Adresse.',
              es: 'La central no responde, compruebe su dirección.',
            },
      );
      if (wasOnline === true && !online) {
        await this.gladys.publishSceneEvent(PANEL_UNREACHABLE_TRIGGER, {
          host: this.config.host,
        });
      }
    } catch (err) {
      logger.error('Status publication failed', err);
    }
  }

  async #publishDevices() {
    await this.gladys.publishDiscoveredDevices(this.entries().map((entry) => entry.device));
  }

  async #publish(previous) {
    const states = [];
    const events = [];
    for (const entry of this.entries()) {
      if (entry.kind === 'sensor') {
        const state = this.sensors.get(entry.zone);
        if (state === undefined) continue;
        states.push({ device_feature_external_id: entry.ids.feature(FEATURE.STATE), state });
        // An event on the EDGE only, and never on the first read: a state
        // already there when the integration starts is not a new alarm.
        const before = previous.get(entry.zone);
        if (before !== undefined && before !== state) {
          events.push({
            key: state === 1 ? ZONE_TRIGGERED_TRIGGER : ZONE_RESTORED_TRIGGER,
            data: {
              device: entry.device.external_id,
              zone: entry.zone,
              type: entry.type,
            },
          });
        }
      } else {
        const state = this.actuators.get(entry.zone);
        if (state === undefined) continue;
        states.push({ device_feature_external_id: entry.ids.feature(FEATURE.ON_OFF), state });
      }
    }
    // Independent publications: a refused state batch must not swallow the
    // alarm events.
    try {
      if (states.length > 0) await this.gladys.publishChangedStates(states);
    } catch (err) {
      logger.error('State publication failed', err);
    }
    for (const { key, data } of events) {
      try {
        await this.gladys.publishSceneEvent(key, data);
      } catch (err) {
        logger.error(`Scene event ${key} failed`, err);
      }
    }
  }

  /** Switch an output (by device external_id), then confirm its state. */
  async setOutputByDevice(externalId, on) {
    const entry = this.findEntry(externalId);
    if (!entry || entry.kind !== 'output') {
      throw new Error(`No output for ${externalId}`);
    }
    await setOutput(this.config, entry.zone, on ? 1 : 0, this.fetchImpl);
    this.actuators.set(entry.zone, on ? 1 : 0);
    await this.gladys.publishState(entry.ids.feature(FEATURE.ON_OFF), on ? 1 : 0);
  }

  /** Start the read loop (idempotent). */
  start() {
    this.stop();
    this.running = true;
    const tick = async () => {
      if (!this.running) return;
      await this.refresh();
      if (this.running) {
        this.timer = setTimeout(tick, this.config.scan_interval * 1000);
      }
    };
    tick().catch((err) => logger.error('Read loop failed', err));
  }

  stop() {
    this.running = false;
    clearTimeout(this.timer);
    this.timer = null;
  }
}
