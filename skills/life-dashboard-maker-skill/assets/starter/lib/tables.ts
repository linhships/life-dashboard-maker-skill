// Reads the two table formats people (and Claude) write by hand: markdown
// tables and CSV. Columns are found by their header's NAME, never by
// position, so adding or moving a column later breaks nothing.

export interface Table {
  /** The markdown heading above it, if any. */
  title: string | null;
  columns: string[];
  rows: string[][];
}

export interface MarkdownParts {
  title: string | null;
  tables: Table[];
  /** Everything that isn't the title or a table. */
  text: string;
}

const isRow = (line: string) => line.trim().startsWith("|");
const isDivider = (line: string) => /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.includes("-");

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\||(?<!\\)\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replaceAll("\\|", "|"));
}

export function parseMarkdown(source: string): MarkdownParts {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const tables: Table[] = [];
  const text: string[] = [];
  let title: string | null = null;
  let heading: string | null = null;
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^(#{1,4})\s+(.*)$/);
    if (h?.[1] === "#" && title === null) {
      title = h[2].trim();
      continue;
    }
    if (isRow(lines[i]) && i + 1 < lines.length && isDivider(lines[i + 1])) {
      const columns = cells(lines[i]);
      const rows: string[][] = [];
      for (i += 2; i < lines.length && isRow(lines[i]); i++) {
        const row = cells(lines[i]);
        if (row.some(Boolean)) rows.push(columns.map((_, n) => row[n] ?? ""));
      }
      i--;
      tables.push({ title: heading, columns, rows });
      continue;
    }
    if (h) heading = h[2].trim();
    text.push(lines[i]);
  }
  return { title, tables, text: text.join("\n").trim() };
}

export function parseCsv(source: string): Table | null {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') cell += text[++i];
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (c === "\n") {
      rows.push([...row, cell.trim()]);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell.trim()]);
  const [columns, ...rest] = rows.filter((r) => r.some(Boolean));
  if (!columns) return null;
  return { title: null, columns, rows: rest.map((r) => columns.map((_, n) => r[n] ?? "")) };
}

/** The position of the first column whose header is one of these names, or -1. */
export function column(table: Table, ...names: string[]): number {
  return table.columns.findIndex((c) => names.includes(plain(c).toLowerCase()));
}

/** A cell without its markdown: "**Soup** [recipe](x)" -> "Soup recipe". */
export function plain(cell: string): string {
  return cell
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|`|~~)/g, "")
    .replace(/(^|\s)[*_](\S.*?)[*_](?=\s|$)/g, "$1$2")
    .replace(/<br\s*\/?>/gi, " ")
    .trim();
}
