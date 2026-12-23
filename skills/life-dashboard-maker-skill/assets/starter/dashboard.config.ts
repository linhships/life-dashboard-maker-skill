import type { DashboardConfig } from "@/lib/types";

// The whole dashboard in one place: the menu, the home page, what is locked
// and what the family may see all follow from this file.
//
// To add a section: add an entry below, put files in its folder, done. For
// something the ready templates can't show, use template "custom" and write
// app/<key>/page.tsx (see the README).
const config: DashboardConfig = {
  name: "Life Dashboard",
  letter: "L",
  owner: "", // "Alex" -> "Good morning, Alex."
  locale: "en-GB",
  currency: "GBP",

  // Columns of the calendar. `name` is what the files' "Who" column says.
  people: [
    { name: "Alex", emoji: "👩" },
    { name: "Sam", emoji: "👨" },
    { name: "Mia", emoji: "👧" },
    { name: "Theo", emoji: "👶" },
  ],

  sections: [
    {
      key: "calendar",
      label: "Calendar",
      description: "The household's week, a column per person.",
      icon: "calendar",
      color: "blue",
      template: "week",
      shared: true,
    },
    {
      key: "meals",
      label: "Meals",
      description: "This week's dinners and the shopping list.",
      icon: "food",
      color: "amber",
      template: "meals",
    },
    {
      key: "news",
      label: "Briefing",
      description: "A short daily digest, newest first.",
      icon: "news",
      color: "slate",
      template: "digest",
    },
    {
      key: "updates",
      label: "Family Updates",
      description: "Photos and little stories for the family.",
      icon: "photos",
      color: "rose",
      template: "feed",
      shared: true,
    },
    {
      key: "lists",
      label: "Lists",
      description: "Vouchers, home jobs, anything that is a table.",
      icon: "list",
      color: "purple",
      template: "table",
    },
    {
      key: "money",
      label: "Money",
      description: "Balances over time, from a simple spreadsheet export.",
      icon: "money",
      color: "emerald",
      template: "metrics",
      unit: "currency",
      lock: "MONEY_PASSCODE",
    },
  ],
};

export default config;
