import path from "path";

// Your real files and the made-up examples live in two separate folders, and
// one explicit switch (USE_SAMPLE_DATA) says which one every page reads.
// There is no "use the real file if it exists, otherwise the example": then
// you could never tell from a page whether its numbers are yours. A missing
// real file is an empty page that says so.
export const IS_SAMPLE = process.env.USE_SAMPLE_DATA?.trim().toLowerCase() === "true";

export const DATA_ROOT = IS_SAMPLE
  ? path.join(/* turbopackIgnore: true */ process.cwd(), "sample-data")
  : path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATA_DIR?.trim() || "data");
