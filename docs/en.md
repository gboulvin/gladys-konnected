# Konnected

Reuse the wired sensors of an old alarm system

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Konnected** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The integration talks to your Konnected panel (Alarm Panel, Alarm Panel Pro or an ESP8266 board) **locally**: no cloud, no account.

- **Panel address / port**: the IP address of the panel on your network (give it a fixed address in your router) and its HTTP port.
- **Access token**: only if your panel requires one.
- **Panel firmware**: _Zones_ for the Alarm Panel and Pro, _Pins_ for older boards.
- **Sensor zones**: comma-separated `zone:type` pairs, e.g. `1:door, 2:window, 3:motion`. Types: `door`, `window`, `motion`, `smoke`, `leak`.
- **Output zones**: zones wired to a siren or relay, e.g. `alarm, out`.
- **Scan interval**: how often the panel is read (2 to 60 s, 5 by default).

Use **Test the connection** to check the address, then open the **Discovery** tab to add the devices.

## Usage

Each sensor zone becomes a binary sensor (1 = triggered: open contact, motion, smoke, leak). Each output becomes a switch. States are read every few seconds and kept in the history.

## Scenes and dashboards

- **Triggers**: _Zone triggered_, _Zone restored_ (filter by sensor or type; variables `zone` and `type`) and _Panel unreachable_.
- **Actions**: _Switch an output_ (siren or relay, on or off) and _Read the panel now_.
- **Widget** _Alarm zones_: panel connection, triggered zones, live state of every sensor and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-konnected/issues).
