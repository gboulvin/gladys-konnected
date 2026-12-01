// Shared fixtures: a fake panel answering like a Konnected board, no network.
export function fakePanelFetch(initial = {}) {
  const panel = {
    mac: 'AA:BB:CC:00:11:22',
    sensors: { 1: 0, 2: 0 },
    actuators: { out: 0 },
    down: false,
    calls: [],
    ...initial,
  };
  const items = (map, key) => Object.entries(map).map(([k, state]) => ({ [key]: k, state }));
  const fetchImpl = async (url, init = {}) => {
    panel.calls.push({ url, method: init.method, body: init.body, headers: init.headers });
    if (panel.down) throw new Error('connect ECONNREFUSED');
    const reply = (body, status = 200) => ({
      ok: status < 400,
      status,
      text: async () => JSON.stringify(body),
    });
    if (init.method === 'GET' && url.endsWith('/status')) {
      return reply({
        mac: panel.mac,
        sensors: items(panel.sensors, 'zone'),
        actuators: items(panel.actuators, 'zone'),
      });
    }
    if (init.method === 'PUT') {
      const { zone, pin, state } = JSON.parse(init.body);
      panel.actuators[zone ?? pin] = state;
      return reply({});
    }
    return reply({}, 404);
  };
  return { panel, fetchImpl };
}
