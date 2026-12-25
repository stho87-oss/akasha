# AKASHA Technical Handoff

Version 1.0.0, backup format 1, database version 1. Built December 2026.

## What this is

A local-first library and progress tracker. Vanilla JavaScript and CSS, no framework, no run-time dependencies, no network calls beyond loading its own files. One source tree builds two outputs:

| Output | What differs |
|---|---|
| `AKASHA-PWA.zip` | Separate files, manifest, icons, service worker |
| `AKASHA.html` | Everything inlined, fonts as data URIs, no service worker |

`AKASHA-Source.zip` holds `src/`, `build.mjs` and `test/`. If it is lost, `app.js` in the PWA is the same source, unminified, with a marker before each original file.

## Build and test

```
node build.mjs                                   # dist/AKASHA-PWA.zip and dist/AKASHA.html
AKASHA_TEST=1 OUT=test-dist node build.mjs       # same app plus window.__t for tests
node test/core.mjs                               # then stage2, stage3, stage4, hosting
```

Needs Node 18 or later and the `zip` command. Tests need Playwright with Chromium (`PW=/path/to/playwright`). Update tests expect older test builds in `releases/t0.1` and `releases/t0.3`, which are included. Bump `version` in `package.json` for a release. The service worker cache name is a hash of the files, so any change triggers an update.

## Source map

Files are joined in name order inside one function scope.

| File | Role |
|---|---|
| `00-util` | `html` template (escapes everything), dates, time parsing, seeded random |
| `10-schema` | `MEDIA`, `FIELDS`, `STATUS`, tags, progress maths, **record validators** |
| `20-store` | IndexedDB, write queue, failure handling, in-memory state `S`, `commit()` |
| `30-ops` | `changeTitle`, `advance`, `undoLast`, `setStatus`, delete, restore, image resizing |
| `40-backup` | Export, `parseBackup`, `planImport`, `mergeTitles`, `importOps`, snapshot |
| `50-ui` | Icons, sigils, rings, sheets, toasts, router, navigation, storage alarm |
| `60` to `63` | Gate, Archive, title page and forms, Settings and import screens |
| `70` to `72` | Memory Fragments, Spoiler Shield, themes |
| `80` to `83` | XP ledger and Hunter Profile, achievements, Oracle, Backlog and Graveyard |
| `90`, `91` | World Map, two extra features |
| `98`, `99` | Test hooks (inert in releases), start-up and service worker registration |

**Patterns.** A screen is `VIEWS.name = { title, view, after }`, and `view` returns `html`. Buttons carry `data-act`, forms `data-form`, inputs `data-change` or `data-input`; handlers live in `ACT`, `FORM`, `CHANGE`. Navigation lists only registered views, so removing a module removes its link. Modules add to title pages through `titleParts`, to settings through `settingsParts`, and react to activity through `activityHooks`.

## Rules that must not be broken

1. **Every interpolated value goes through `html`.** Use `raw()` only for markup you generate. Titles and notes are untrusted text.
2. **All writes go through `commit()`.** It updates `S`, renders, saves in one transaction, queues retries and raises the alarm. The two exceptions are `touch()` and `runImport()`.
3. **Progress or status changes go through `changeTitle()`**, which writes the event that undo, history and XP depend on.
4. **Unknown is `null`.** Never turn it into 0, and never infer progress from totals or another adaptation.
5. **Never mutate** what `eventsOf`, `live` or any `derived()` value returns. They are cached. This caused a real bug during the build.
6. **Never delete on import.** Deletion is a flag. Only "Erase these for good" removes data, and only on request.
7. **Do not change what `akasha` (database name), store names or existing field names mean.** Old libraries and backups must keep opening.

## Data

IndexedDB `akasha`, stores `titles`, `notes`, `events`, `art` (key `id`) and `meta` (key `k`).

- **Title:** `id, title, alt[], creator, medium, genres[], tags[], universe, artId, track, progress{}, totals{}, status, pub, rating, fav, dateAdded, dateStarted, dateCompleted, lastAccessed, updatedAt, platform, link, notes, related[], collections[], unitMinutes, backlog{priority, order, reason, by, commitment}, drop{reasons[], note, at}, run, runs[], xpKey, mergedIds[], resurrected, deleted?, purged?`
- **progress / totals:** `season, episode, volume, chapter, book, time (seconds), percent`, each a number or `null`. `track` is the unit one tap advances. A unit can restart inside another (`MEDIA[x].scope`): episodes inside seasons, chapters inside books.
- **status:** `active, caughtup, completed, hold, dropped, planned, reread`. `active` is shown as Reading, Watching or Listening.
- **Note:** `id, titleId, type, body, progress{}, at, updatedAt, run, resolved, deleted?`
- **Event:** `id, titleId, at, day, mode, kind, medium, track, before, after, void, updatedAt`. `mode` is `live` or `record`. Undo sets `void`.
- **Art:** `id, data` (JPEG data URI, longest side 760 px). Art ids are never reused.
- **meta keys:** `profile, settings, collections, ach, backup, seen, boot, snapshot`.

**Backup file:** `{ app: "AKASHA", format: 1, appVersion, exportedAt, counts, checksum, data: { titles, notes, events, art, meta } }`. The checksum only warns. A higher `format` is refused. To change the shape: raise `FORMAT`, convert old shapes in `parseBackup` before validation, raise `DB_VER` if stores change, and add defaults in the `clean*` functions. Validators run on import only, so new title fields also need a safe read for records already in the database.

**Import:** same `id` and same content is skipped. Same `id` and different content asks, with the newer preselected. A different `id` with the same name and medium is offered as a duplicate, and `mergedIds` stops it being asked again. Notes that differ are both kept. A full snapshot is written first; if it does not fit, the import stops. The import itself is one transaction.

**Storage alarm:** at start the app writes a token, reads it back, and checks for one from an earlier session. No storage gives a permanent red banner and memory-only use. A failed write keeps the change on screen, shows the banner and retries. If the app remembers having titles but storage is empty, it says the library was cleared.

## XP

Never stored. `ledger()` recomputes it from events: a high-water mark per title, unit and scope; only live progress past the mark earns; 400 progress XP a day at most; half of a title's earned XP once for finishing (limit 150); 40 for each new built-in genre. Level `l` needs `100(l-1) + 6(l-1)(l-2)` XP. Rank thresholds are in `RANKS`. Achievements keep their date once earned; undo takes back only what that step unlocked.

It resists accidents and casual farming, not a determined owner. Renaming a deleted title or switching its one-tap unit can earn credit again, within the daily limit.

## Implemented

Everything in sections 4.A to 4.J, the starter library, six themes, reduced motion and both builds. **Nothing in the brief was cut.** Two extras, of the three allowed:

- **Where you left off.** After 14 days away, a title opens with your own last note, people to remember and open questions, limited to notes at or before your position.
- **Rank ascension.** A short sequence when live progress reaches a new rank.

Decisions worth knowing:

- Titles without a cover get a sigil drawn from the name. The number of sides shows the medium.
- Rereading starts a new run at zero and keeps the first run's position. Spoiler Shield then defaults to the current run and offers the earlier position.
- In Spoiler Shield, notes past the boundary cannot be selected. Notes with no comparable position are left unselected with a warning.
- Marking a title Completed jumps to its known total. A large jump counts as history, not activity.
- Genres and tags are never filled in for you, including for the starter library.

## Known limitations

- **Never run on a real phone, or in Safari's or Firefox's engine.** Only Chromium was available. Safari is the largest risk.
- No automatic sync. Transfer is by backup file, and merging works per title, not per field.
- The library belongs to one web address in one browser. The iPhone home screen app and the Safari tab are separate.
- Safari removes script-written storage after seven days of browser use without a visit. Home screen apps are exempt according to WebKit, but the system can still clear data when space is short.
- The app cannot confirm that a backup file was really saved, only that it was handed to the phone.
- Artwork is kept as text, about a third larger than the image. The safety snapshot briefly doubles storage use.
- Covers replaced during an import stay in storage and in backups as unused images.
- Achievements such as "Hold 25 titles" count your library as it stands, including what you import.
- The map lays out up to a few hundred titles comfortably. Long names can overlap when islands are dense.
- With the Celestial theme, the iPhone status bar text may be hard to read, because it stays white.
- English only. Dates and numbers follow the device.

## Good next steps

1. Run the phone checklist in the Quickstart and fix what Safari shows.
2. Run the test suites in WebKit (`playwright install webkit`).
3. Clean up unused artwork.

Fonts: Marcellus and Albert Sans, SIL Open Font License, text included in `fonts/OFL.txt`.
