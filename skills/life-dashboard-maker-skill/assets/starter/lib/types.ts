import type { IconName } from "@/components/icons";
import type { ThemeColor } from "@/lib/theme";

// Ready page templates. What each one reads is described in lib/readers.ts
// and, for people, in the README.
export type Template = "week" | "meals" | "digest" | "feed" | "metrics" | "table" | "custom";

export interface Section {
  /** The address: "meals" -> /meals. Lowercase letters, digits and dashes. */
  key: string;
  label: string;
  description: string;
  icon: IconName;
  color: ThemeColor;
  template: Template;
  /** Folder inside the data folder. Default: the key. */
  folder?: string;
  /** Put it under a heading in the menu, together with others of that name. */
  group?: string;
  /** Name of the .env.local variable holding its passcode, e.g. "MONEY_PASSCODE". */
  lock?: string;
  /** Also shown on the cut-down copy that can be shared with family. */
  shared?: boolean;
  /** metrics: how to write the numbers. */
  unit?: "currency" | "number";
}

export interface Person {
  name: string;
  emoji: string;
}

export interface DashboardConfig {
  name: string;
  letter: string;
  owner: string;
  locale: string;
  currency: string;
  people: Person[];
  sections: Section[];
}

/** What the menu needs to know about a section - nothing the shared copy hides. */
export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  group?: string;
}
