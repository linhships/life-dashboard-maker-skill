# Life Dashboard Maker

**Your household's whole week on one private page, running on your own computer.** Tell Claude what you want on it; this skill builds it from a finished starter app.

![Clicking through the dashboard: today, calendar, meals, photo updates, lists, money, the three looks, and the phone version](docs/demo.gif)

<sub>Everything shown is made-up example data.</sub>

- 🏠 **Private.** Your files stay on your computer. No account, no database, no subscription for the dashboard.
- 🎨 **Finished, not generated from scratch.** Six page types, three looks, a proper phone version.
- 🤖 **Fed by Claude.** Ready prompts for scheduled tasks that fill the calendar, the meal plan and your morning briefing.
- 👵 **Shareable, safely.** A separate copy for the grandparents, behind a passcode, that can't show your private pages.

## Install

**Claude Code, Codex, Cursor and others**, in a terminal:

```sh
npx skills add linhships/life-dashboard-maker-skill
```

**Claude Code, as a plugin:**

```
/plugin marketplace add linhships/life-dashboard-maker-skill
/plugin install life-dashboard-maker-skill@linhships
```

**Claude app:** download [`life-dashboard-maker-skill.skill`](https://github.com/linhships/life-dashboard-maker-skill/releases/latest/download/life-dashboard-maker-skill.skill) and add it to your skills in Claude's settings.

The dashboard itself needs [Node.js](https://nodejs.org) 20.9 or newer.

## Then just ask

> Make me a life dashboard with our family calendar, a meal plan and a daily briefing.

> Build a private page where the grandparents can see photos of the kids, but nothing else.

> Add a page to my dashboard that shows which vouchers are about to expire.

> I love this photo. Make my dashboard look like it.

## What you get

| Page | Good for | You (or Claude) drop in |
| --- | --- | --- |
| **Calendar** | who is where today, a column per person | a markdown table per week |
| **Meals** | this week's dinners and the shopping list | a markdown table per week |
| **Briefing** | news, or any daily or weekly digest | a markdown file per day |
| **Updates** | photos and videos, like a private Instagram | a folder per post |
| **Lists** | vouchers, home jobs, contacts, with countdowns and copy buttons | any table or CSV |
| **Money** | balances over time, behind a passcode | a CSV |
| **Your own** | anything else | Claude writes the page |

![Four pages of the dashboard on a phone](docs/phone.jpg)

## How it works

```
 Claude, a scheduled task, or you
              │  writes plain files
              ▼
      a folder on your computer
              │  read fresh on every page load
              ▼
        your dashboard ──► you, on this computer
              │
              └─ Tailscale (a private network, optional)
                   ├─► your phone: everything
                   └─► family: only the pages you share
```

**Files are the data.** Change a file, refresh the page. You can open everything in a text editor, and leave whenever you like: your files don't need the app.

**Private by default.** The app listens on your own computer only. A lock without a passcode stays shut. Before anything is shared, a script checks that every private page is "not found" on the family copy, and refuses if one isn't.

**npm for everything.** `npm run dev`, `serve` (keeps running, rebuilds itself), `check`, `tailscale`, `backup` (with a test restore).

## Only the app, without an AI

```sh
git clone https://github.com/linhships/life-dashboard-maker-skill
cp -r life-dashboard-maker-skill/skills/life-dashboard-maker-skill/assets/starter my-dashboard
cd my-dashboard
npm install
npm run setup     # needed once: puts the pages in place, makes example data
npm run dev       # http://localhost:3000
```

## What's in the skill

| | |
| --- | --- |
| [`SKILL.md`](skills/life-dashboard-maker-skill/SKILL.md) | the steps the AI follows |
| [`assets/starter`](skills/life-dashboard-maker-skill/assets/starter) | the app: Next.js, TypeScript, Tailwind |
| [`design.md`](skills/life-dashboard-maker-skill/references/design.md) | the look, and how to make your own |
| [`sections.md`](skills/life-dashboard-maker-skill/references/sections.md) | file formats, adding pages |
| [`fresh-data.md`](skills/life-dashboard-maker-skill/references/fresh-data.md) | prompts for scheduled tasks |
| [`tailscale.md`](skills/life-dashboard-maker-skill/references/tailscale.md) | your phone, and the family copy |
| [`keeping-it-running.md`](skills/life-dashboard-maker-skill/references/keeping-it-running.md) | always on, backup, restore |
| [`lessons.md`](skills/life-dashboard-maker-skill/references/lessons.md) | the bugs we already had, so you don't |

It grew out of a real dashboard, used every day by a family with small children.

## Good to know

- The computer has to be awake for other devices to reach the dashboard.
- Passcodes keep people out of pages. They don't encrypt the files on your disk.
- It isn't built for the open internet. Keep your data and `.env.local` out of public repositories.
- Like any skill, this one has your AI run code on your computer. It is all readable here: have a look first.

## Contributing

Made a page or a look others would like? Open a pull request, with a screenshot using example data only. Something broken? Open an issue with your system, your Node version and what `npm run check` says, but no passcodes and no family details.

If it brings some calm to your week, a ⭐ helps others find it.

[MIT licence](LICENSE). Not affiliated with Anthropic or Tailscale.
