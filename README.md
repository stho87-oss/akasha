# AKASHA

A personal archive of worlds, stories and adventures: a library, progress tracker and discovery app for anime, manga, manhwa, novels and audiobooks. It runs offline, needs no account, and keeps all data on the device.

## Build

```
node build.mjs
```

This writes `dist/AKASHA-PWA.zip` (the installable app, for static hosting) and `dist/AKASHA.html` (the portable copy). It needs Node 18 or later and the `zip` command.

## Documents

- [Quickstart](docs/Quickstart.md): hosting, installing, phone checklist, backups
- [Technical Handoff](docs/Technical-Handoff.md): architecture, data format, rules to keep, limitations
- [Test Report](docs/Test-Report.md): what was tested on version 1.0.0, and what was not

## Keep out of this repository

Library backups (`akasha-backup-*.json`) hold personal notes and history. Git ignores files with that name.
