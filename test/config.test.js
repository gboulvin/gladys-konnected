import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, parseSensors, parseSwitches } from '../src/config.js';

test('normalizeConfig applies the defaults and clamps the values', () => {
  const config = normalizeConfig();
  assert.equal(config.port, 80);
  assert.equal(config.api, 'zones');
  assert.equal(config.scan_interval, 5);
  assert.equal(normalizeConfig({ scan_interval: '1' }).scan_interval, 2);
  assert.equal(normalizeConfig({ scan_interval: 999 }).scan_interval, 60);
  assert.equal(normalizeConfig({ port: 'abc' }).port, 80);
  assert.equal(normalizeConfig({ host: ' 10.0.0.2 ' }).host, '10.0.0.2');
  assert.equal(normalizeConfig({ api: 'pins' }).api, 'pins');
});

test('parseSensors reads zone:type pairs and drops the invalid ones', () => {
  assert.deepEqual(parseSensors('1:door, 2:Motion, 3, 4:bogus, 1:window, bad/zone:door'), [
    { zone: '1', type: 'door' },
    { zone: '2', type: 'motion' },
    { zone: '3', type: 'door' },
  ]);
  assert.deepEqual(parseSensors(undefined), []);
});

test('parseSwitches reads output zones once each', () => {
  assert.deepEqual(parseSwitches('alarm, OUT;alarm,,'), [{ zone: 'alarm' }, { zone: 'out' }]);
});
