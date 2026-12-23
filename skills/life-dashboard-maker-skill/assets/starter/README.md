# Life dashboard

One private page for the household: calendar, meals, briefing, photo updates,
lists, money. It runs on your own computer and reads plain files from a
folder. No account, no database, nothing uploaded.

## Start

You need [Node.js](https://nodejs.org) 20.9 or newer.

```sh
npm install
npm run setup     # settings file, example data, local git history
npm run dev       # http://localhost:3000
```

It opens with made-up example data. To see your own:

1. Make a folder for it, outside this one, e.g. `Documents/my-dashboard-data`.
2. In `.env.local` set `DATA_DIR=` to that folder and `USE_SAMPLE_DATA=false`.
3. Stop `npm run dev` (Ctrl-C) and start it again.
4. **Settings** in the dashboard shows what each page found, and which lines it couldn't read.

## Files

One folder per section inside your data folder. Columns are found by name, so order doesn't matter.

| Page | File | What's in it |
| --- | --- | --- |
| Calendar | `calendar/2026-01-05.md` (the Monday) | table: Date, Time, Event, Who, Where |
| Meals | `meals/2026-01-05.md` (the Monday) | table: Day, Meal, Dish, Notes; then any text, e.g. groceries |
| Briefing | `news/2026-01-05.md` | any markdown; each `## heading` becomes a card |
| Family Updates | `updates/2026-01-05-snow-day/` | photos, videos and `post.md` with the caption |
| Lists | `lists/anything.md` or `.csv` | any table |
| Money | `money/anything.csv` | `date,group,name,value` |

Working examples of each are in `sample-data/`.

## Commands

| | |
| --- | --- |
| `npm run dev` | for changing things: http://localhost:3000 |
| `npm run serve` | for using it: fast, keeps running, rebuilds after code changes. Private copy on port 3400, shared copy on 3500 |
| `npm run serve:reload` | rebuild now |
| `npm run check` | finds mistakes in the settings and the code |
| `npm run tailscale` | your phone and your family: `phone`, `share`, `off` |
| `npm run backup` | copy to `BACKUP_TO`; `npm run backup -- --loop` for daily |
| `npm run sample` | fresh example data, dated around today |

## Change it

- **Name, people, sections, what is locked or shared:** `dashboard.config.ts`.
- **Colours and shapes:** the first block of `app/globals.css`; three looks to pick from under Settings.
- **A page of your own:** in `dashboard.config.ts` give the section `template: "custom"`, then write `app/<key>/page.tsx` starting with `<SectionFrame sectionKey="<key>">`. SectionFrame is what applies the lock and the sharing rules.

## Privacy

- `lock: "MONEY_PASSCODE"` puts a section behind the passcode of that name in `.env.local`. No passcode set means locked, not open. It locks again after 15 idle minutes.
- The locks keep people using your screen or network out. They don't encrypt the files on your disk: that is FileVault (Mac) or BitLocker (Windows).
- The shared copy only answers for sections with `shared: true`; everything else is "not found" there.
- The servers listen on this computer only. Other devices get in through Tailscale or not at all.
- `.env.local`, `data/` and the logs are never put into git.
