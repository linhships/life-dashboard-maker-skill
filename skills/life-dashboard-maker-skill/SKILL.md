---
name: life-dashboard-maker-skill
description: Build someone a private "life dashboard" that runs on their own computer - one good-looking place for the family calendar, meals, a daily briefing, photo updates, lists, money and pages of their own - from a ready starter app (Next.js, npm), with optional access from their phone and a passcode-protected copy for family through Tailscale. Use whenever someone wants a life, family, home or household dashboard, a personal hub or home base, a "family command centre", a private page for grandparents, or wants the files Claude or scheduled tasks make for them shown in one place, even if they don't say "dashboard" or "app". Also use to add a page to, restyle, share, back up or fix a dashboard made with it.
---

# Life dashboard maker

Give someone a private dashboard for their household: a small web app on their own computer that shows files from a folder. This comes from a real one in daily use by a family with small children. The starter in `assets/starter` is that dashboard's skeleton, working, with the mistakes already taken out. Copy it and adapt it; don't build from an empty folder.

`assets/preview.jpg` shows how it looks. Show it to the person if your app can display pictures.

## The idea, which decides everything else

**Files are the data.** Claude, a scheduled task or the person writes plain files (markdown tables, CSV, folders of photos) into a data folder. The dashboard only reads them, fresh on every page load. So:

- Nothing to sync, no database, no login, no monthly bill. Any page can be fixed in a text editor.
- "Add a meal plan" never means changing code. It means writing a file.
- The code can be shared or thrown away without touching anyone's data, because the data lives *outside* the project folder.

**Local first, private by default.** The servers listen on `127.0.0.1` only. Other devices get in through Tailscale, or not at all.

**One file describes the dashboard:** `dashboard.config.ts`. The menu, home page, locks, sharing and example data all follow from it.

## How to work

Go in this order and show something early: the starter runs with example data within minutes, and people know what they want once they see it.

### 1. Ask only what changes the build

One short message:

- What should be on it? Offer the six ready pages below; most people pick three or four and one of their own.
- Who is in the household (names as they should appear)?
- Where does the information live today: calendar app, notes, spreadsheets, an existing folder of Claude's output?
- Is anyone else going to look at it, on which devices? What must they never see?
- Mac, Windows or Linux? Are they happy to paste commands into a terminal?

Skip what you already know. Locale and currency follow from where they live.

### 2. Get it running

Copy the whole `assets/starter` folder to where they keep projects, name it, then in that folder:

```sh
npm install
npm run setup
npm run dev      # http://localhost:3000
```

`npm run setup` is not optional: it also gives three folders in `app/` their real names (`_section_` becomes `[section]`), without which every page is "not found". Paths in these notes are the names after setup.

npm is the default throughout: every task is an `npm run` command, listed in the starter's README. Don't switch to another package manager, Docker or a hosting service unless they ask.

**Where to run these:** on the person's own computer, by you if you have a real shell there, otherwise by them. Give exact commands, one block at a time, starting with `cd` to the folder. Never run `npm install` or a build from a Linux sandbox or virtual machine that merely has their folder mounted: it installs Linux programs into the folder and the dashboard then fails on their Mac or Windows PC. Editing files from there is fine. If you can only work in a sandbox, test in a copy there and hand over the project without `node_modules` and `.next`.

If Node is missing or older than 20.9, they install the LTS version from nodejs.org.

### 3. Make it theirs

Edit `dashboard.config.ts`: name, letter, people, sections. Then `npm run sample` for example data that matches, and `npm run check`. Let them look, pick a look under Settings, and react.

| Template | For | Reads |
| --- | --- | --- |
| `week` | calendar, a column per person | one file a week |
| `meals` | meal plan and groceries | one file a week |
| `digest` | briefing, news, weekly summary | one file a day |
| `feed` | photo updates like a private Instagram | one folder per post |
| `table` | vouchers, jobs, contacts, anything in rows | any table |
| `metrics` | savings, weight, energy use, anything over time | CSV |
| `custom` | whatever doesn't fit | a page you write |

The same template can be used many times: a dashboard can have three `digest` sections. Read `references/sections.md` for the exact formats and before writing a custom page.

Read `references/design.md` before changing the look or building a page of your own. It is short, and it is why the pages look like one thing.

### 4. Connect their own files

1. Make the data folder outside the project. Set `DATA_DIR` and `USE_SAMPLE_DATA=false` in `.env.local`, restart.
2. Convert one real thing first (this week's calendar, say), look at it together, then do the rest.
3. Open **Settings**: it lists what every page found and every line it couldn't read. Fix until each says OK.
4. Set up what keeps it fresh. A dashboard nobody feeds is dead in two weeks. `references/fresh-data.md` has ready prompts for scheduled tasks.

If they already have a folder of notes in another shape, don't make them reformat it. Change the reader in `lib/readers.ts` (or write a custom page) to fit their files.

### 5. Locks, phone, family

- `lock: "MONEY_PASSCODE"` on a section, then **the person types** the passcode into `.env.local` themselves. Never ask for it, type it, repeat it or read it out; if you must look at `.env.local`, look at the names only: `grep -o '^[A-Z_]*=' .env.local`. A lock with no passcode stays shut; that is deliberate.
- For daily use: `npm run serve` instead of `npm run dev`. Faster, and it runs two copies: private (3400) and shared (3500).
- Their own phone or tablet, or a page for the grandparents: follow `references/tailscale.md`. Read it before running anything there. The order of the steps is what keeps private pages private.

### 6. Leave it in good shape

- `npm run check` passes and `npm run build` works, on their computer.
- Everything committed to the local git. No remote unless they ask: this is a household's private life, and a public repository by accident is the worst thing that can happen to it.
- `BACKUP_TO` set and one `npm run backup` seen to work. See `references/keeping-it-running.md`.
- Tell them in a few lines: how to start it, where the files go, what is locked and shared, and that it's only reachable while the computer is awake.

## Rules that are there for a reason

- **Never mix example and real data.** `USE_SAMPLE_DATA` is one switch for all pages. A page that quietly falls back to examples when a file is missing will one day show someone invented numbers as their own.
- **An empty page says why.** Every template names the folder it looked in and shows what a file looks like. Do the same in custom pages, and count what couldn't be read instead of dropping it.
- **Every page starts with `SectionFrame`.** It checks the lock and the shared copy's rules *before* anything is read from disk. API routes don't have it: they call `findSection` and `isRequestOpen` themselves, as `app/api/media/[section]/route.ts` does.
- **Private to the shared copy means "not there".** `proxy.ts` allows a short list of exact addresses. Add to that list; never turn it into a list of things to block.
- **Test the phone every time.** Most looks at a dashboard are on one, for five seconds, with a child on the other arm.
- **Report back when it works,** not when it's written. Open the page yourself, at phone and desktop width, with their real files.

`references/lessons.md` has the bugs that cost the most time. Read it when something behaves oddly, and before saying that something is fixed.

## Files

- `assets/starter/`: the app. Its `README.md` is for the person.
- `assets/preview.jpg`: how it looks.
- `references/sections.md`: file formats, adding sections, writing a custom page.
- `references/design.md`: the look, the pieces, the rules.
- `references/fresh-data.md`: prompts for scheduled tasks that write the files.
- `references/tailscale.md`: phone access and the shared copy.
- `references/keeping-it-running.md`: always on, updates, backup, restore.
- `references/lessons.md`: what went wrong before.
