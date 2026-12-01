// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed like the manifest and
// registered by index.js with `gladys.onSceneAction`. Scene TRIGGERS are fired
// by the panel monitor (src/panel.js).
//
// Rules: `fields` arrive resolved by the core; resolve the declared scalar
// `outputs`; throwing fails this action only; never fire a scene event as a
// consequence of an action (a scene bound to it would loop).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Switch a siren or relay output on or off.
  async set_output(gladys, { fields, panel }) {
    logger.info(`Scene action set_output <- ${fields.device} ${fields.state}`);
    await panel.setOutputByDevice(fields.device, fields.state === 'on');
    return { applied: true };
  },

  // Read the panel right now, instead of waiting for the next scan.
  async refresh_panel(gladys, { panel }) {
    const online = await panel.refresh();
    return { online, triggered_zones: panel.triggeredZones().length };
  },
};
