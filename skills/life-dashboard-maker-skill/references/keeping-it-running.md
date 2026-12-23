# Keeping it running

## dev or serve

- `npm run dev` (3000): while changing things. Shows edits at once, slower, stops with the terminal tab.
- `npm run serve` (3400 private, 3500 shared): for using it. One build for both copies; looks every 10 minutes whether code changed and rebuilds (about a minute of downtime); restarts a server that died; keeps the previous build if a new one fails. `npm run serve:reload` rebuilds now. Starting it twice is safe: the new one takes over.

Both can run at the same time. New *data* never needs a rebuild or a restart. A change in `.env.local` needs one.

## The computer has to be awake

Asleep means unreachable, for everyone. Honest options:

- Accept it. For many households "works when the laptop is open" is enough.
- Mac, plugged in: `caffeinate -is npm run serve` keeps it awake while that runs, with the lid open.
- A computer that stays on: an old laptop, a Mac mini, a small PC. A phone or tablet can show the dashboard but can't run it.
- Hosting it somewhere is a different project: the files would have to leave the house, and the locks here aren't built for the open internet.

## Starting by itself on a Mac

`~/Library/LaunchAgents/local.life-dashboard.plist`, with the two paths changed (`which npm` gives the first):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>local.life-dashboard</string>
  <key>ProgramArguments</key><array>
    <string>/bin/zsh</string><string>-lc</string>
    <string>cd "/Users/YOU/life-dashboard" &amp;&amp; exec npm run serve</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardErrorPath</key><string>/tmp/life-dashboard.err</string>
</dict></plist>
```

Then `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/local.life-dashboard.plist`; `launchctl bootout gui/$(id -u)/local.life-dashboard` stops it. If the project or data is in Documents, Desktop or iCloud Drive, macOS may block a background program from reading it: move them to a folder directly under the home folder, or run it from Terminal. On Windows, Task Scheduler with `npm run serve` at log-on.

## Backup

`BACKUP_TO=` in `.env.local`: a folder on an external drive or in a cloud folder. If it is a cloud folder, say plainly that the data is then with that provider.

- `npm run backup`: once. `npm run backup -- --loop`: daily while it runs, making up for missed days.
- It keeps the git history as one file, test-restored before it counts; the data folder; and earlier versions of changed files. It never deletes anything from the backup, so it grows.
- Passcodes are left out. After a loss, set new ones.
- Commit first: uncommitted code is only in the project folder.
- On a Mac, "Operation not permitted" for iCloud or a drive: System Settings, Privacy & Security, Files and Folders, allow Terminal.

**Restore:** `git clone history/<newest>.bundle life-dashboard`, copy `data/` back, then `npm install`, `npm run setup`, and set `DATA_DIR` and the passcodes in `.env.local`.

## Git without GitHub

`npm run setup` makes a local history. Commit after every finished change; that is the undo button. There is no remote, on purpose. If the person wants one, it must be private, and check first that no real names, passcodes or data are in any earlier commit, not just the latest.

## Updating

Now and then: commit, `npm update`, `npm run check`, `npm run build`, look at two pages, commit. If it breaks: `git checkout package.json package-lock.json && npm install`.
