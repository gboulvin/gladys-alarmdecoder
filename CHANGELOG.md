# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-05

### Added

- First version of the AlarmDecoder integration: local TCP link to an AlarmDecoder (AD2PI, AD2USB, AD2SERIAL), Honeywell/Ademco and DSC panels.
- Devices: the panel (armed away/home, ready, alarm, fire, AC power, battery, chime), the configured zones and the configured relays, all read-only.
- Scene triggers: alarm mode changed, alarm triggered, fire alarm, zone opened, power trouble, AlarmDecoder offline.
- Scene action to arm (home, away, night) or disarm the panel, and a Configuration button to test the connection.
- Dashboard widget showing the state of the alarm, with optional arm and disarm buttons.
- Manifest texts, documentation and messages in English, French, German and Spanish.

### Changed

- Checked the SDK `@gladysassistant/integration-sdk`: 0.16.1 is already the latest version.

### Removed

- The demo devices, the weather example and their tests from the template.

[Unreleased]: https://github.com/gboulvin/gladys-alarmdecoder/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-alarmdecoder/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-alarmdecoder/releases/tag/v1.1.0
