# What went wrong before

Bugs and detours from the dashboard this comes from. The starter avoids them; keep it that way when you change things.

## Privacy

- **The private copy ended up on the shared port.** A script's default was the full dashboard on the published port. Now the ports are fixed and `npm run tailscale share` tests before it publishes.
- **Servers listened on `0.0.0.0`.** Anyone on the Wi-Fi, and anyone the computer was shared with, could open the private copy by its port number.
- **Section names in browser scripts.** Pages were locked, but the menu's list was compiled into a script anyone could download. The server passes the menu to the browser as props, filtered.
- **A photo's address worked without the passcode.** Pages were locked, files weren't. Every route that sends a file checks the lock itself.
- **Real details in a public repository.** Names in comments and example files count too, and deleting the latest version doesn't delete history.

## Data

- **New post missing until the second reload.** A cache answered with the old list and refreshed itself afterwards. Fast enough without one: read the folder each time. If a page gets slow, remember results by a fingerprint of the files (names, sizes, times) and wait for the new result when it differs.
- **Yesterday's date at night.** `toISOString()` is UTC. Use `todayIso()` and the other helpers in `lib/dates.ts`.
- **Column moved, page wrong.** Reading "the third column" broke as soon as a task added one. Find columns by name.
- **Rows silently dropped.** Nobody notices what isn't there. Report every line you skip.
- **Total suddenly halved** because one account was updated later than the others. Keep each account's last value.

## Speed

- **A photo page took half a minute on a phone.** Originals of 5 to 15 MB each, all at once. Resize on the server, load a few posts, then more on scrolling, only the visible photo of each post plus the next one.
- **Videos didn't play on iPhones.** Safari insists on being able to ask for parts of a file ("range requests"). The media route does this.

## Building

- **`Module not found: Can't resolve 'fs'`:** browser code importing a value from a file that reads the disk. Types are fine, values aren't. `npm run check` shows the path.
- **Everything broke after an install from a sandbox:** Linux programs in `node_modules` on a Mac. Delete `node_modules` and `.next`, `npm install` on the computer itself.
- **A setting "doesn't work":** `.env.local` is read at start. Restart, or `npm run serve:reload`.
- **`npm run dev` shows something old:** stop it, delete `.next/dev`, start again.
- **A stray `.git/index.lock` or `HEAD.lock`:** a git command was interrupted, or ran somewhere it may not delete files. Make sure no git is running, then remove it.

## Working with the person

- Fixed means seen working in their setup, with their files, on the device they complained about. Not "the code looks right now".
- Never fix a bug by asking them to redo or rename their work.
- Change what was asked. When they say "only this one", leave the rest.
- Do a reversible first version and let them react. "Hide it for now" is a normal answer: one line removed from the config, page and files stay.
- Give commands one at a time, and say what they should see afterwards.
