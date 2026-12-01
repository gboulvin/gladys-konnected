// -----------------------------------------------------------------------------
// Entry point of the Konnected integration: SDK wiring only. The panel logic
// lives in src/panel.js and src/konnected.js. Handlers are registered BEFORE
// connect(). The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { Panel } from './src/panel.js';
import { testConnection } from './src/actions.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const panel = new Panel(gladys);
panel.setConfig(normalizeConfig());

// Discovery: read the panel (its MAC gives the device ids), then publish.
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the panel');
  await panel.refresh();
  await gladys.publishDiscoveredDevices(panel.entries().map((entry) => entry.device));
});

// Command: the user switches an output (siren, relay).
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  await panel.setOutputByDevice(device.external_id, value === 1);
});

// Configuration screen button.
gladys.onAction('test_connection', () => testConnection(panel));

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, panel }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, panel }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, panel }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  panel.setConfig(normalizeConfig(newConfig));
  panel.start();
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    panel.setConfig(normalizeConfig(await gladys.getConfig()));
    panel.start();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, prüfen Sie die Logs der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.on('disconnected', () => panel.stop());

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  panel.stop();
});

logger.info('Starting the Konnected integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
