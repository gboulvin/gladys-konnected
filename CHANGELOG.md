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

## [1.1.0] - 2026-12-01

### Added

- First version of the Konnected integration, created from the Gladys JavaScript template.
- Local connection to a Konnected panel (zone and pin firmware): wired sensors (door, window, motion, smoke, leak) as binary sensors, siren and relay outputs as switches.
- Scene triggers `zone_triggered`, `zone_restored` and `panel_unreachable`; scene actions `set_output` and `refresh_panel`; dashboard widget `panel_status`.
- Configuration button "Test the connection"; descriptions, texts and documentation in English, French, German and Spanish.
- New cover image.

### Removed

- The template's demo devices, weather example, demo triggers, actions and widget.

[Unreleased]: https://github.com/gboulvin/gladys-konnected/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-konnected/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-konnected/releases/tag/v1.1.0
