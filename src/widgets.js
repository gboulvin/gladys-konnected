// -----------------------------------------------------------------------------
// Dashboard widget: the state of the panel and of its wired zones. The zone
// tiles are bound to the device features (live); the status rows and the
// button are computed here. See the SDK README, "Dashboard widgets".
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'widgets' });

export const PANEL_STATUS_WIDGET = 'panel_status';
const ACTIONS = { REFRESH: 'refresh' };

const text = (en, fr, de, es) => ({ en, fr, de, es });

export const WIDGETS = {
  [PANEL_STATUS_WIDGET]: {
    async get(gladys, { panel }) {
      logger.debug(`onWidgetGet <- ${PANEL_STATUS_WIDGET}`);
      const triggered = panel.triggeredZones();
      const online = panel.online === true;
      const components = panel
        .entries()
        .filter((entry) => entry.kind === 'sensor')
        .map((entry) => ({
          type: 'value',
          label: `Zone ${entry.zone} (${entry.type})`,
          icon: 'shield',
          device_feature: entry.device.features[0].external_id,
        }));
      return {
        ttl_seconds: 60,
        components: [
          {
            type: 'status',
            items: [
              {
                label: text('Panel', 'Panneau', 'Zentrale', 'Central'),
                icon: 'wifi',
                value: online
                  ? text('Connected', 'Connecté', 'Verbunden', 'Conectado')
                  : text('Unreachable', 'Injoignable', 'Nicht erreichbar', 'Inaccesible'),
                color: online ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
              },
              {
                label: text(
                  'Triggered zones',
                  'Zones déclenchées',
                  'Ausgelöste Zonen',
                  'Zonas activadas',
                ),
                icon: 'bell',
                value: triggered.length > 0 ? triggered.map(({ zone }) => zone).join(', ') : '0',
                color: triggered.length > 0 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          ...components,
          {
            type: 'button',
            label: text('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, panel }) {
      logger.info(`onWidgetAction <- ${PANEL_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const online = await panel.refresh();
        return online
          ? text('Panel read.', 'Panneau lu.', 'Zentrale gelesen.', 'Central leída.')
          : text(
              'The panel does not answer.',
              'Le panneau ne répond pas.',
              'Die Zentrale antwortet nicht.',
              'La central no responde.',
            );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
