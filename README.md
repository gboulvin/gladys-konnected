# Konnected

Reuse the wired sensors of an old alarm system with a Konnected panel, locally (no cloud).

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

Local HTTP API of the panel, polled every few seconds: sensors, outputs, scene triggers/actions and a dashboard widget.

## Install

From Gladys: **Integrations** → external integrations store → **Konnected** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-konnected · Open in a codespace: https://codespaces.new/gboulvin/gladys-konnected

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-konnected:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
