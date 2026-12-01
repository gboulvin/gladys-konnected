import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { Panel } from '../src/panel.js';
import { PANEL_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { fakePanelFetch } from './helpers.js';

const widget = WIDGETS[PANEL_STATUS_WIDGET];

async function setup(initial) {
  const gladys = createFakeGladys();
  const { panel: hardware, fetchImpl } = fakePanelFetch(initial);
  const panel = new Panel(gladys, { fetchImpl });
  panel.setConfig(normalizeConfig({ host: '10.0.0.5', sensors: '1:door, 2:motion' }));
  await panel.refresh();
  return { gladys, hardware, panel };
}

const getContent = ({ gladys, panel }) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', panel });

test('the content is valid, with one live tile per sensor zone', async () => {
  const ctx = await setup({ sensors: { 1: 1, 2: 0 } });
  const content = await getContent(ctx);
  assert.deepEqual(validateWidgetContent(content), []);
  const features = new Set(
    ctx.panel.entries().flatMap((entry) => entry.device.features.map((f) => f.external_id)),
  );
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2);
  for (const tile of tiles) assert.ok(features.has(tile.device_feature));
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[1].value, '1', 'zone 1 is listed as triggered');
});

test('an unreachable panel shows in danger color, and the content stays valid', async () => {
  const ctx = await setup();
  ctx.hardware.down = true;
  await ctx.panel.refresh();
  const content = await getContent(ctx);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].items[0].color, 'danger');
});

test('the refresh button reads the panel and answers a short toast', async () => {
  const ctx = await setup();
  const message = await widget.action(ctx.gladys, {
    actionKey: 'refresh',
    params: {},
    settings: {},
    panel: ctx.panel,
  });
  assert.ok(message.en.length <= 200);
  await assert.rejects(
    widget.action(ctx.gladys, { actionKey: 'nope', params: {}, settings: {}, panel: ctx.panel }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
