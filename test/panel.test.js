import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { getStatus, setOutput } from '../src/konnected.js';
import { Panel, listEntries } from '../src/panel.js';
import { fakePanelFetch } from './helpers.js';

const config = normalizeConfig({
  host: '192.168.1.50',
  sensors: '1:door, 2:motion',
  switches: 'out',
});

function setup(initial) {
  const gladys = createFakeGladys();
  const { panel: hardware, fetchImpl } = fakePanelFetch(initial);
  const panel = new Panel(gladys, { fetchImpl });
  panel.setConfig(config);
  return { gladys, hardware, panel };
}

test('the discovery payload is accepted by Gladys and keyed on the panel MAC', async () => {
  const gladys = createFakeGladys();
  const entries = listEntries(gladys, config, 'aabbcc001122');
  assert.equal(entries.length, 3);
  await gladys.publishDiscoveredDevices(entries.map((entry) => entry.device));
  for (const { device } of entries) {
    for (const feature of device.features) {
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
      assert.equal(typeof feature.read_only, 'boolean');
      assert.equal(typeof feature.has_feedback, 'boolean');
    }
    assert.ok(device.external_id.includes('aabbcc001122'));
  }
  assert.deepEqual(listEntries(gladys, config, ''), [], 'no MAC, no device');
});

test('getStatus normalizes the MAC and the states, bare arrays included', async () => {
  const { fetchImpl } = fakePanelFetch();
  const status = await getStatus(config, fetchImpl);
  assert.equal(status.mac, 'aabbcc001122');
  assert.equal(status.sensors.get('1'), 0);
  const bare = await getStatus(config, async () => ({
    ok: true,
    text: async () => JSON.stringify([{ pin: 1, state: 1 }]),
  }));
  assert.equal(bare.sensors.get('1'), 1);
});

test('a bad address or an HTTP error is refused', async () => {
  await assert.rejects(getStatus(normalizeConfig({ host: 'a/b' })), /invalid/);
  await assert.rejects(
    getStatus(config, async () => ({ ok: false, status: 401, text: async () => '' })),
    /HTTP 401/,
  );
});

test('setOutput speaks zones or pins, with the token', async () => {
  const { panel: hardware, fetchImpl } = fakePanelFetch();
  await setOutput({ ...config, auth_token: 'secret' }, 'out', 1, fetchImpl);
  assert.equal(hardware.calls[0].url, 'http://192.168.1.50:80/zone');
  assert.equal(hardware.calls[0].headers.Authorization, 'Bearer secret');
  await setOutput({ ...config, api: 'pins' }, '8', 1, fetchImpl);
  assert.equal(hardware.calls[1].url, 'http://192.168.1.50:80/device');
  assert.deepEqual(JSON.parse(hardware.calls[1].body), { pin: 8, state: 1 });
});

test('the first read publishes states and fires no event', async () => {
  const { gladys, panel } = setup({ sensors: { 1: 1, 2: 0 } });
  assert.equal(await panel.refresh(), true);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'an existing state is not a new alarm');
  assert.ok(gladys.fake.discoveredDevices.length === 3, 'devices published once the MAC is known');
  assert.equal(gladys.fake.states.length >= 3, true);
});

test('a zone change fires zone_triggered then zone_restored, once each', async () => {
  const { gladys, hardware, panel } = setup();
  await panel.refresh();
  hardware.sensors[1] = 1;
  await panel.refresh();
  await panel.refresh();
  hardware.sensors[1] = 0;
  await panel.refresh();
  assert.deepEqual(
    gladys.fake.sceneEvents.map((event) => event.key),
    ['zone_triggered', 'zone_restored'],
  );
  const [{ data }] = gladys.fake.sceneEvents;
  assert.equal(data.zone, '1');
  assert.equal(data.type, 'door');
  assert.ok(data.device.includes('aabbcc001122'));
});

test('an unreachable panel fires panel_unreachable once and recovers', async () => {
  const { gladys, hardware, panel } = setup();
  await panel.refresh();
  hardware.down = true;
  assert.equal(await panel.refresh(), false);
  assert.equal(await panel.refresh(), false);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((event) => event.key),
    ['panel_unreachable'],
  );
  hardware.down = false;
  assert.equal(await panel.refresh(), true);
  assert.equal(panel.online, true);
});

test('switching an output calls the panel and confirms the state', async () => {
  const { gladys, hardware, panel } = setup();
  await panel.refresh();
  const output = panel.entries().find((entry) => entry.kind === 'output');
  await panel.setOutputByDevice(output.device.external_id, true);
  assert.equal(hardware.actuators.out, 1);
  assert.equal(gladys.fake.states.at(-1).state, 1);
  await assert.rejects(panel.setOutputByDevice('ext:nope', true), /No output/);
});

test('the read loop scans at the configured interval until stopped', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { hardware, panel } = setup();
  panel.start();
  await new Promise((resolve) => setImmediate(resolve));
  const first = hardware.calls.length;
  t.mock.timers.tick(5000);
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(hardware.calls.length > first);
  panel.stop();
  const stopped = hardware.calls.length;
  t.mock.timers.tick(20000);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(hardware.calls.length, stopped);
});
