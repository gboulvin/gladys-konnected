import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { Panel, SCENE_TRIGGER_KEYS } from '../src/panel.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { testConnection } from '../src/actions.js';
import { fakePanelFetch } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ host: '10.0.0.5', sensors: '1:door', switches: 'out' });

function setup() {
  const gladys = createFakeGladys();
  const { panel: hardware, fetchImpl } = fakePanelFetch({ sensors: { 1: 1 } });
  const panel = new Panel(gladys, { fetchImpl });
  panel.setConfig(config);
  return { gladys, hardware, panel };
}

test('set_output switches the chosen output and reports it', async () => {
  const { gladys, hardware, panel } = setup();
  await panel.refresh();
  const output = panel.entries().find((entry) => entry.kind === 'output');
  const result = await SCENE_ACTIONS.set_output(gladys, {
    fields: { device: output.device.external_id, state: 'on' },
    panel,
  });
  assert.deepEqual(result, { applied: true });
  assert.equal(hardware.actuators.out, 1);
});

test('set_output fails on a device that is not an output', async () => {
  const { gladys, panel } = setup();
  await panel.refresh();
  const sensor = panel.entries().find((entry) => entry.kind === 'sensor');
  await assert.rejects(
    SCENE_ACTIONS.set_output(gladys, {
      fields: { device: sensor.device.external_id, state: 'on' },
      panel,
    }),
    /No output/,
  );
});

test('refresh_panel returns only the declared outputs', async () => {
  const { gladys, panel } = setup();
  const result = await SCENE_ACTIONS.refresh_panel(gladys, { panel });
  assert.deepEqual(result, { online: true, triggered_zones: 1 });
  const declared = manifest.scene_actions
    .find((action) => action.key === 'refresh_panel')
    .outputs.map((output) => output.key);
  assert.deepEqual(Object.keys(result), declared);
});

test('the test_connection action answers in every language', async () => {
  const { panel, hardware } = setup();
  for (const down of [false, true]) {
    hardware.down = down;
    const message = await testConnection(panel);
    for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(message[lang]);
  }
});

test('scene events only carry keys their trigger declares', async () => {
  const { gladys, hardware, panel } = setup();
  await panel.refresh();
  hardware.sensors[1] = 0;
  await panel.refresh();
  hardware.sensors[1] = 1;
  await panel.refresh();
  hardware.down = true;
  await panel.refresh();
  const fired = new Set(gladys.fake.sceneEvents.map((event) => event.key));
  assert.deepEqual([...fired].sort(), [...SCENE_TRIGGER_KEYS].sort());
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((entry) => entry.key === key);
    const declared = [...(trigger.fields ?? []), ...trigger.variables].map((f) => f.key);
    for (const name of Object.keys(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} would be dropped`);
    }
  }
});
