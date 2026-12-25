# AKASHA Test Report

Version 1.0.0, tested 24 December 2026.

**84 of 84 automated tests pass on the final code.** They ran in headless desktop Chromium at 390 by 844 with touch turned on, clicking through the real interface. The test build is the release plus one object that lets tests read the app's state. The exact released files were then opened as well: both versions loaded all 15 starter titles, opened every screen, reloaded with the library intact, and logged no errors.

**Not tested on any real phone, nor in Safari's or Firefox's engine.** I tried to install both engines and this environment blocked the download.

## What the brief asked for

| Asked for | How it was checked |
|---|---|
| First launch, empty library | Run |
| Adding, editing, deleting | Run, including restore |
| Advancing and undoing | Run, including rapid taps and undo after a reload |
| Reloading and persistence | Run |
| Decimal chapters | Run |
| Unknown progress and totals | Run |
| Completed versus caught up | Run |
| Several adaptations of one title | Run |
| Search and filtering | Run |
| Notes and spoiler boundaries | Run |
| Recommendations | Run |
| Achievement calculations | Run for the unlock and undo logic and several achievements. The other conditions were checked by reading the code |
| Duplicate imports | Run |
| Malformed backups | Run with 8 bad files, plus one with broken records |
| Artwork in backup and restore | Run, compared byte for byte |
| Theme switching | Run for all six, with contrast measured |
| Mobile layouts | Run at 320, 390, 430, 820 and 1440 wide. Simulated, not a device |
| Offline reopening | Run with the server stopped |
| Installation assets | Run: manifest, icon sizes, Chromium installability check. No real install |
| Storage failure | Run: no storage, a refused write, wiped storage |
| 100 or more fictional entries | Run with 160 titles, 3,000 history entries and 40 covers |

## Every test

### Core: library, progress, saving, backups (37 of 37)

- Pass: First launch shows an empty archive with no invented titles
- Pass: Empty library: Archive and Settings open without errors
- Pass: Starter library: optional, formats confirmable, nothing fabricated
- Pass: Two adaptations of one title are linked and keep separate progress
- Pass: Add a title with progress; it is history, not activity
- Pass: Only fields for the chosen medium are shown
- Pass: One tap from the Gate advances, one tap undoes
- Pass: Five rapid taps count as five
- Pass: Decimal chapters save, and one tap moves to the next whole chapter
- Pass: Bad progress values are refused with a reason
- Pass: Reload keeps everything, and undo still works after a reload
- Pass: Reaching the total asks: finished, or caught up
- Pass: Anime moves to the next season; audiobook reads timestamps
- Pass: Unknown progress stays unknown; the button asks instead of guessing
- Pass: Edit every kind of field, custom cover, link check
- Pass: Rating, favourite, drop with reasons, bring back with progress intact
- Pass: Rereading starts a new run and keeps the first
- Pass: Search, filters and sorting
- Pass: Bulk edit changes only what was filled in
- Pass: Delete, undo, delete again, restore from Settings
- Pass: Titles containing HTML are shown as text
- Pass: Export downloads one JSON file holding artwork (akasha-backup-2026-12-24-2200.json)
- Pass: Share menu route: the shared file is a complete backup, and cancelling records nothing
- Pass: Restore into an empty copy gives an identical library, artwork included
- Pass: Importing the same backup twice changes nothing
- Pass: Conflict: older backup never overwrites silently; choice is honoured; Go back works
- Pass: Same title added separately on two devices is offered as a duplicate and merges once
- Pass: Damaged and foreign files are refused and change nothing (8 bad files)
- Pass: Backup with some broken records: good ones load, bad ones are counted, hostile values are stripped
- Pass: No storage at all: says so plainly and still works
- Pass: A write that fails raises the alarm, keeps the change, then recovers
- Pass: Storage wiped by the browser is noticed on next launch
- Pass: Two open tabs stay in step
- Pass: Install assets: manifest, icons, service worker
- Pass: Offline: server stopped, app reopens and saves
- Pass: No errors and no outside network requests during the whole run
- Pass: Portable HTML file works from disk, saves, and accepts a PWA backup

### Themes, Memory Fragments, Spoiler Shield (12 of 12)

- Pass: Update from build 0.1: the app offers a reload, and the old library opens intact
- Pass: Fragments are stamped with progress at the time of writing
- Pass: A note from further on is veiled until asked for
- Pass: Notebook filters by chapter, volume, type and date
- Pass: Shield card: right boundary, future notes locked out, uncertain notes not preselected
- Pass: Stricter boundary drops later notes; a later boundary is refused
- Pass: One tap copies exactly what the preview shows
- Pass: Unknown progress gives a spoiler-free card even when a total is known
- Pass: Another adaptation never lends its progress to the card
- Pass: Notes survive a backup and restore
- Pass: All six themes apply, persist, and keep text contrast at 4.5 or better (lowest 5.41)
- Pass: No errors

### Hunter Profile, achievements, Oracle, Backlog, Graveyard (17 of 17)

- Pass: Level curve is steady and ranks sit where stated (E 0, D 472, C 1332, B 2760, A 5336, S 9636, SS 16380, SSS 26432, Mythic 42812, Transcendent 68112)
- Pass: Setup progress is history: no XP, shown separately
- Pass: Logging earns XP; undoing takes it back; repeating earns nothing extra
- Pass: Editing progress down and up again earns nothing extra
- Pass: Switching Completed on and off pays once
- Pass: Completing a title you never logged pays nothing
- Pass: Importing the same backup again adds no XP
- Pass: Deleting a title and adding it back does not reset its marks
- Pass: Daily limit stops progress XP but not the record
- Pass: Rereading counts as activity but earns no XP
- Pass: Achievements: 30 or more, unique, unlocked by real conditions, taken back by undo (40 achievements)
- Pass: Hunter profile, calendar, year view and honours render
- Pass: Oracle follows wishes and time, never offers dropped or finished titles, explains itself
- Pass: Oracle rerolls through every match before repeating (4 matches)
- Pass: Backlog: arrows and drag reorder and change priority, and survive a reload
- Pass: Graveyard keeps reasons; resurrection keeps progress and notes
- Pass: No errors, no outside requests

### World Map, extras, layout, speed, 160-title library (14 of 14)

- Pass: Update from build 0.3 keeps 160 titles, 3,000 entries and 40 covers
- Pass: Speed with 160 titles and 3,000 entries (4x slowed processor) (start 627 ms, gate 60 ms, archive 71 ms, hunter 68 ms, map 106 ms, backlog 76 ms, honours 61 ms, tap 56 ms, search 16 ms)
- Pass: Map draws every title once, for all three groupings
- Pass: No two map points overlap (closest 49)
- Pass: Map: select, follow a connection, open the title, come back to the same place
- Pass: Map filters by medium and status; drag and zoom move it
- Pass: Pinch with two fingers zooms the map
- Pass: Touch drag reorders the Backlog
- Pass: Where you left off appears after two weeks away, uses only your safe notes, and leaves once you continue
- Pass: Rank ascension plays once for live progress, not for undo or import
- Pass: No sideways scrolling at 320, 390, 430, 820 and 1440 wide, and controls are finger sized
- Pass: Reduced motion stops all animation
- Pass: Every control has a name for screen readers; every action is wired up (76 actions)
- Pass: No errors, no outside requests

### Hosting and release files (4 of 4)

- Pass: Works from a subfolder address, offline too (as on GitHub Pages)
- Pass: Works on hosts that redirect index.html to a clean address
- Pass: Portable to installed: a library made in the HTML file imports into the PWA
- Pass: Released files hold no test code, no invented titles, and no outside addresses

Builds 0.1, 0.2 and 0.3 were each opened by a later build with their libraries intact. 0.1 and 0.3 were updated straight to 1.0; 0.2 was too, in a separate run of the second suite.

The speed test slowed the processor four times to stand in for a phone. It is an estimate, not a phone measurement.

## Bugs the tests and screenshots found, now fixed

- Opening an idle title could drop its latest history entry from memory, which broke undo until a reload. Saved data was not affected.
- Dragging in the Backlog ended early, because moving the row cancelled the drag.
- The achievement banner blocked buttons at the top of the screen. Taps now pass through it.
- A message bar covered the bulk edit bar.
- Style names collided and stretched progress bars, and date fields ran off narrow screens.
- Selected options were not marked as selected.

## Checked by reading the code only

- Safari-specific behaviour: dialogs, home screen storage, saving files.
- The request for persistent storage. The call runs, but Chromium's test mode does not show how a phone answers.
- Most individual achievement conditions, and the Oracle's scoring weights.
- The two-tap limit for common actions.

## Not tested

- Real iPhone or Android: installing, long-term storage, photo picking, the share menu (tested with a stand-in), vibration.
- Safari and Firefox.
- Screen readers. Names on controls were checked automatically, but nothing was listened to.
- A real hosting service. Two common hosting setups were imitated locally.
- Libraries far beyond 160 titles.

The Quickstart has the phone checks to run.

Test titles existed only in temporary test browsers. A test confirms that the released files contain no test code, test titles or outside addresses.
