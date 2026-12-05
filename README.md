# AlarmDecoder

DSC and Honeywell alarm panels via AlarmDecoder: arm, disarm, zones, relays

_Intégration AlarmDecoder pour Gladys Assistant._

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js). It talks to an [AlarmDecoder](https://www.alarmdecoder.com) (AD2PI, AD2USB, AD2SERIAL) over the local network, through its ser2sock port.

> Status: first version. Follow the progress in the [issues](https://github.com/gboulvin/gladys-alarmdecoder/issues).

## Install

From Gladys: **Integrations** → external integrations store → **AlarmDecoder** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-alarmdecoder · Open in a codespace: https://codespaces.new/gboulvin/gladys-alarmdecoder

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-alarmdecoder:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
