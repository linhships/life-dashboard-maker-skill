# Sections and file formats

## Contents
- How a section is described
- The six templates and their files
- Writing a custom page
- Extending a template

## How a section is described

In `dashboard.config.ts`:

```ts
{
  key: "garden",              // address (/garden) and folder name
  label: "Garden",            // menu and heading
  description: "What to sow and when.",
  icon: "garden",             // a name from components/icons.ts
  color: "emerald",           // badge colour, see lib/theme.ts
  template: "table",
  folder: "home/garden",      // optional: another folder inside the data folder
  group: "House",             // optional: sections with the same group fold into one menu entry
  lock: "GARDEN_PASSCODE",    // optional: name of a variable in .env.local, never the passcode
  shared: true,               // optional: also on the shared copy
  unit: "currency",           // metrics only
}
```

Order in the file is order in the menu. Use `group` once the menu has more than about eight entries. A section can't be both `lock` and `shared`; `npm run check` says so.

## The six templates

Rules for all of them: file names start with the date as `YYYY-MM-DD`; columns are found by **name**, so order and extra columns don't matter; files and folders starting with `_` or `.` are ignored; what can't be read is listed under Settings.

### week
`calendar/2026-01-05.md`, named after the first day of that week.

```markdown
| Date | Time | Event | Who | Where |
|---|---|---|---|---|
| 2026-01-05 | 16:00–17:00 | Swimming | Mia | Leisure centre |
| Sat | All day | Family day | Everyone | |
```

- `Date`: a date, or a weekday of that week. `Time` empty or "All day": shown first.
- `Who`: names from `people` in the config, several with commas. "Everyone", or a name the config doesn't know, goes in the Everyone column (and the unknown name is reported).
- The page opens on today, with arrows to the other weeks. Keep past files.

### meals
`meals/2026-01-05.md`: a table with `Day`, `Dish` and optionally `Meal` (default Dinner) and `Notes`. Any text after it, usually `## Groceries` with `- [ ]` items, is shown below. The ticks are read-only.

### digest
`news/2026-01-05.md`: any markdown. Text before the first `##` is the introduction; each `## Heading` becomes a card. Keep items to one or two sentences with the source linked: this is read standing up.

### feed
One folder per post: `updates/2026-01-05-snow-day/` with photos (`.jpg .png .webp`), videos (`.mp4 .mov`) and `post.md` (plain text caption). Several posts a day are fine. Order: newest folder name first, photos by file name (`01.jpg`, `02.jpg`).

- iPhone photos are often HEIC, which most browsers can't show. Convert on a Mac: `sips -s format jpeg IMG_1.heic --out 01.jpg`.
- Photos stay full size on disk; the app makes small copies for the page.

### table
Every table in every `.md` and `.csv` in the folder becomes a tab. The first column is the title of each entry. By column name:

- a name with *date, due, expires, until*: soonest first, with "12 days" next to it. Dates as `2026-01-31` or day first, `31/01/2026`.
- a name with *code, voucher, number, ref*: a copy button.
- `[text](https://…)` and bare addresses become links.

### metrics
Any `.csv` with `date,group,name,value`:

```csv
date,group,name,value
2026-01-31,Savings,Rainy day,4200
2026-01-31,Pension,Workplace,15000
```

One row per account per date. A total, a card per group, a stacked chart, a list. An account keeps its last value until a newer one, so not everything has to be updated on the same day; a closed account needs one row with 0. Leave out account numbers: a name is enough. Numbers use a decimal point (`1234.50`, `£1,234.50`); a decimal comma is refused and reported.

Groups are stacked, so this suits things that add up. For things that don't (weight, temperature), write a custom page with a line chart.

## Writing a custom page

Set `template: "custom"` in the config, then `app/<key>/page.tsx`:

```tsx
import fs from "fs";
import path from "path";
import { SectionFrame } from "@/components/SectionFrame";
import { Card, Empty } from "@/components/ui";
import { folderOf } from "@/lib/readers";
import { parseMarkdown } from "@/lib/tables";

export default function PlantsPage() {
  return (
    <SectionFrame sectionKey="plants">
      {(section) => {
        const file = path.join(folderOf(section), "plants.md");
        if (!fs.existsSync(file)) return <Empty folder={folderOf(section)} example={"| Plant | Water |\n|---|---|\n| Fern | Weekly |"} />;
        const [table] = parseMarkdown(fs.readFileSync(file, "utf8")).tables;
        return <Card>{table?.rows.map((row) => <p key={row[0]}>{row.join(": ")}</p>)}</Card>;
      }}
    </SectionFrame>
  );
}
```

- Read files *inside* the function given to `SectionFrame`. It only runs once the lock is open.
- Move reading into `lib/readers.ts` as soon as it is more than a few lines.
- Something to click? Put that part in its own file with `"use client"` at the top and pass it plain data. It may import *types* from the readers, never values: the build fails, and `npm run check` says where.
- Never import `dashboard.config.ts` in a `"use client"` file: it would put every section's and person's name into a script that the shared copy hands to anyone.
- Need an API route (an upload, a download)? Check `findSection` and `isRequestOpen` first, accept only file names you find in the folder's own listing, and leave it off `proxy.ts` unless the shared copy needs it.

## Extending a template

Prefer changing the template over a custom page when the wish is general ("show the whole month", "tick off groceries"). The files are small: `components/templates/*.tsx` for what it looks like, `lib/readers.ts` for what it reads, `scripts/make-sample.mjs` for the example. Change all three together.

Writing back to files (ticking off groceries) is the first step away from "the app only reads". If wanted: write to a temporary file and rename it over the original, re-read just before writing so an edit made elsewhere isn't lost, only on the private copy, and behind the section's lock.
