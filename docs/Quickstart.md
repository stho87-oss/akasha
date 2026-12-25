# AKASHA Quickstart

**Use the installed app every day.** That is `AKASHA-PWA.zip`, put on free hosting once and then added to your home screen. `AKASHA.html` is a spare: it keeps its own separate library, and phones can clear it.

## 1. Put the app online (once, about five minutes)

Phones only install apps from a web address, so the files need a home. Any free static host works. No library data is ever uploaded: the host only holds the app itself.

**Netlify, the simplest route.** A computer is easiest, because the page is built around dragging a file in.

1. Open **app.netlify.com/drop**.
2. Drag in `AKASHA-PWA.zip`. If it wants a folder, unzip it first and drag the folder.
3. Sign up for a free account and claim the site. An unclaimed site is password protected and deleted within about an hour.
4. In the project's settings, make sure visitors can open it without signing in to Netlify. Some teams are set to private by default.
5. Copy the address, which ends in `netlify.app`.

**Other choices.** Cloudflare Drop (`cloudflare.com/drop`) also takes a zip and must be claimed within an hour. On GitHub Pages, unzip first and upload the contents. Hosts change their free plans, so check the terms when you sign up.

> **Keep that address.** Your library belongs to the exact address you installed from. A different address, even with the same files, starts empty.

## 2. Install it

**iPhone:** open the address in **Safari**, tap **Share**, then **Add to Home Screen**. If you are offered **Open as Web App**, leave it on. Open AKASHA from the new icon before adding anything. The home screen app and the Safari tab do not share a library.

**Android:** open the address in **Chrome**, open the menu, then tap **Install app** or **Add to Home screen**.

Use iOS 16.4 or later, or a current version of Chrome.

## 3. Start your library

1. Tap **Review the starter library**. Check the format of each title, because those are suggestions. Your progress is left blank.
2. Open a title and tap **Record progress**. For chapters you read before today, choose **I am correcting the record**.
3. From then on, **Next chapter** on the Gate is one tap, with **Undo** right after it.
4. Mark what a title is like under **Edit**. The Oracle needs those tags to recommend well.

## 4. Check it on your own phone

I tested in a desktop browser at phone sizes, not on a real iPhone or Android, so please run this once before you rely on it.

- [ ] **Install.** AKASHA opens from its icon, full screen, with no browser bar.
- [ ] **Save.** Add a title and tap Next chapter twice. Close the app fully (swipe it away) and reopen it. The chapter is still right.
- [ ] **Storage.** Settings, under Storage, now says **Saving works**.
- [ ] **Offline.** Turn on airplane mode, close the app fully and reopen it. It opens, and Next chapter still works after another reopen.
- [ ] **Cover.** Choose a cover from your photos.
- [ ] **Backup.** Settings, **Export a backup**. Find the `akasha-backup-…json` file in Files or Downloads.
- [ ] **Restore.** Open `AKASHA.html` in a browser, on this phone or a computer, and import that file. Your titles and the cover appear.

If the saving or offline check fails, do not enter your whole library yet.

## 5. Back up

There is no cloud copy. **If you lose the phone or delete the app, the library goes with it unless you have a backup.** Export one after any big session and keep it somewhere off the phone. AKASHA reminds you when changes pile up.

## 6. Move between devices, or between the two versions

Nothing syncs by itself. On the old device, **Export a backup**. On the other, **Settings, Import a backup**. You see what is new, identical, different or duplicated before anything changes, and **Go back to before the last import** reverses it.

Use one device as your main one. If you change both, import in both directions.

## 7. Updating the app later

Export a backup first. Then upload the new files to the **same site**. On Netlify, open the project and drop the new folder under **Production deploys**. Next time you open AKASHA online it offers **Reload**. Your library stays.
