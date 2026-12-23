// npm run sample - made-up example files for every section in
// dashboard.config.ts, dated around today. Rewrites sample-data/ each time,
// so keep nothing of your own there.
//
// It also documents the formats: what it writes for a template is exactly
// what that template reads.
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { inRoot, loadConfig } from "./lib.mjs";

const config = await loadConfig();
const OUT = inRoot("sample-data");
const pad = (n) => String(n).padStart(2, "0");
const iso = (offset) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const monday = -((new Date().getDay() + 6) % 7);
const who = (i) => config.people[i % Math.max(1, config.people.length)]?.name ?? "Everyone";
const table = (head, rows) => [head, head.map(() => "---"), ...rows].map((r) => `| ${r.join(" | ")} |`).join("\n") + "\n";

function write(section, name, content) {
  const file = path.join(OUT, section.folder ?? section.key, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function week(section) {
  for (const start of [monday - 7, monday, monday + 7]) {
    const rows = [
      [0, "08:30–09:00", "School run", who(1), ""],
      [0, "16:00–17:00", "Swimming", who(2), "Leisure centre"],
      [1, "09:00–17:00", "Office day", who(0), "City"],
      [1, "15:30–16:30", "Playdate", who(3), "Park café"],
      [2, "18:30–19:30", "Yoga", who(0), "Studio"],
      [2, "12:30", "Dentist", who(1), "High Street"],
      [3, "09:30–11:00", "Music group", who(3), "Library"],
      [4, "All day", "Working from home", `${who(0)}, ${who(1)}`, ""],
      [4, "17:00–18:00", "Football", who(2), "Green"],
      [5, "11:00–14:00", "Brunch with friends", "Everyone", "At home"],
      [6, "All day", "Family day", "Everyone", ""],
    ];
    write(section, `${iso(start)}.md`, `# Week of ${iso(start)}\n\n` + table(["Date", "Time", "Event", "Who", "Where"], rows.map(([d, ...rest]) => [iso(start + d), ...rest])));
  }
}

function meals(section) {
  const weeks = [
    ["Lentil soup", "Chicken and rice", "Pesto pasta", "Fish tacos", "Pizza night", "Vegetable curry", "Roast chicken"],
    ["Tomato pasta", "Salmon and potatoes", "Bean chilli", "Omelette and salad", "Noodle stir-fry", "Burgers", "Mushroom risotto"],
  ];
  const notes = ["Double the sauce", "", "Freeze half", "", "", "Everyone helps", ""];
  weeks.forEach((dishes, i) => {
    const start = monday - 7 + i * 7;
    const rows = dishes.map((dish, d) => [iso(start + d), "Dinner", dish, notes[d]]);
    write(section, `${iso(start)}.md`, "# Meal plan\n\n" + table(["Day", "Meal", "Dish", "Notes"], rows) + "\n## Groceries\n\n- [ ] Tinned tomatoes, 4\n- [ ] Salmon, 4 fillets\n- [x] Rice\n- [ ] Spinach\n- [ ] Lemons\n");
  });
}

function digest(section) {
  for (const d of [-2, -1, 0]) {
    write(section, `${iso(d)}.md`, `# Morning briefing\n\nAn invented example. A scheduled task can write one of these a day.\n
## Around the world\n\n- **A quiet day for headlines** ([Example](https://example.com)): one or two sentences on what happened and why it matters to you.\n- **Trains run on time**: a second item, equally short.\n
## Close to home\n\n- **Library opens late on Thursdays** from next month.\n- **Road works** on the school route until Friday; leave ten minutes earlier.\n
## Worth reading\n\n1. A long read about gardens ([Example](https://example.com)).\n2. An interview with a clockmaker.\n
## This weekend\n\nDry on Saturday, showers on Sunday. The market is on.\n`);
  }
}

const drawing = (sky, hill, sun, x) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350"><rect width="1080" height="1350" fill="${sky}"/><circle cx="${x}" cy="380" r="130" fill="${sun}"/><path d="M0 900 Q270 ${700 + x / 8} 540 880 T1080 820 V1350 H0Z" fill="${hill}" opacity=".75"/><path d="M0 1080 Q360 ${900 + x / 6} 700 1060 T1080 1010 V1350 H0Z" fill="${hill}"/></svg>`);

async function feed(section) {
  const posts = [
    [0, "park-morning", "First frost this morning. We counted eleven dogs and one very brave robin.", [["#dfe8e4", "#5f8a76", "#f0d9a8", 760], ["#e9e2d6", "#7c8f6a", "#e5b98f", 300]]],
    [-2, "baking", "Biscuits!\n\nThe recipe said twenty. We made fourteen, because someone was eating the dough.\n\nThe star ones were for the grandparents, the round ones for the neighbours, and the ones that broke were declared the best of all. There is flour in places we will be finding until spring.", [["#f1e1d3", "#b9785c", "#f6efe2", 540]]],
    [-5, "library-day", "Library day. Seven books came home, all of them about diggers.", [["#dde3ec", "#5d7295", "#efe3c8", 420], ["#ece4ee", "#8a78a0", "#f0d3c0", 700], ["#e2ece0", "#6d9068", "#f3e2a9", 250]]],
    [-9, "no-photos", "No photos today, just a note: the first whole night of sleep. Everybody up at seven, astonished.", []],
  ];
  for (const [d, name, text, photos] of posts) {
    const dir = `${iso(d)}-${name}`;
    write(section, `${dir}/post.md`, `${text}\n`);
    for (const [i, colours] of photos.entries()) write(section, `${dir}/0${i + 1}.jpg`, await sharp(drawing(...colours)).jpeg({ quality: 82 }).toBuffer());
  }
}

function lists(section) {
  write(section, "vouchers.md", "# Vouchers\n\n" + table(["Shop", "Code", "Expires", "Notes"], [
    ["Example Toys", "HELLO-10", iso(5), "10 off 50"],
    ["Example Shoes", "SPRING-15", iso(24), "First order only"],
    ["Example Books", "READ-MORE", iso(140), "[Shop](https://example.com)"],
    ["Example Garden", "TULIP-5", iso(-12), ""],
  ]));
  write(section, "home-jobs.csv", `Job,Due date,Who,Notes\nBoiler service,${iso(12)},${who(0)},"Ask for a morning, not a day"\nClean the gutters,${iso(40)},${who(1)},\nTest smoke alarms,${iso(2)},${who(0)},Every room\nFix the garden gate,,${who(1)},Needs a new hinge\n`);
}

function metrics(section) {
  const rows = ["date,group,name,value"];
  const now = new Date();
  for (let m = 11; m >= 0; m--) {
    const end = new Date(now.getFullYear(), now.getMonth() - m, 0, 12);
    const date = `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;
    const t = 11 - m;
    rows.push(`${date},Savings,Rainy day,${4200 + t * 150}`, `${date},Savings,Holiday,${900 + (t % 6) * 180}`, `${date},Pension,Workplace,${15000 + t * 420 + (t % 3) * 260}`, `${date},Investments,Index fund,${6100 + t * 210 - (t % 4) * 340}`);
  }
  write(section, "balances.csv", rows.join("\n") + "\n");
}

const make = { week, meals, digest, feed, table: lists, metrics, custom: () => {} };
fs.rmSync(OUT, { recursive: true, force: true });
for (const section of config.sections) await make[section.template](section);
console.log("created  sample-data/ (made-up examples, rewritten every time)");
