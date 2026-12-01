// Handlers of the manifest `actions` (buttons of the Configuration screen).

/**
 * `test_connection`: read the panel once and say what was found. The message
 * is shown under the button, in every language the manifest supports.
 */
export async function testConnection(panel) {
  const ok = await panel.refresh();
  if (!ok) {
    return {
      en: 'The panel does not answer: check its address, port and token.',
      fr: 'Le panneau ne répond pas : vérifiez son adresse, son port et son jeton.',
      de: 'Die Zentrale antwortet nicht: prüfen Sie Adresse, Port und Token.',
      es: 'La central no responde: compruebe su dirección, puerto y token.',
    };
  }
  const zones = panel.sensors.size;
  return {
    en: `Panel found (${zones} sensor zones read).`,
    fr: `Panneau trouvé (${zones} zones de capteurs lues).`,
    de: `Zentrale gefunden (${zones} Sensorzonen gelesen).`,
    es: `Central encontrada (${zones} zonas de sensores leídas).`,
  };
}
