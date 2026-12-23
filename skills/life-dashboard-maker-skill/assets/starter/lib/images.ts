import crypto from "crypto";
import fs from "fs";
import path from "path";
import { Readable } from "stream";

// Photos straight from a phone are 5-15 MB each: far too heavy for a page
// full of them. Each is resized once (turned upright from its EXIF
// orientation), kept in .next/cache, and served from there afterwards.
const CACHE = path.join(/* turbopackIgnore: true */ process.cwd(), ".next", "cache", "dashboard-images");
const PRIVATE = "private, max-age=86400";

export async function imageResponse(file: string, edge: number): Promise<Response> {
  const stat = await fs.promises.stat(file);
  const key = crypto.createHash("sha1").update(`${file}|${stat.size}|${stat.mtimeMs}|${edge}`).digest("hex");
  const cached = path.join(CACHE, `${key}.jpg`);
  let data = await fs.promises.readFile(cached).catch(() => null);
  if (!data) {
    const sharp = (await import("sharp")).default;
    data = await sharp(file)
      .rotate()
      .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();
    await fs.promises.mkdir(CACHE, { recursive: true });
    await fs.promises.writeFile(cached, data).catch(() => {});
  }
  return new Response(new Uint8Array(data), { headers: { "Content-Type": "image/jpeg", "Cache-Control": PRIVATE } });
}

/** A video, in the pieces the browser asks for - iPhones play nothing without that. */
export async function videoResponse(file: string, range: string | null): Promise<Response> {
  const { size } = await fs.promises.stat(file);
  const headers: Record<string, string> = {
    "Content-Type": /\.mov$/i.test(file) ? "video/quicktime" : "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": PRIVATE,
  };
  const body = (start: number, end: number) => Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
  const wanted = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (!wanted || (!wanted[1] && !wanted[2])) {
    return new Response(body(0, size - 1), { headers: { ...headers, "Content-Length": String(size) } });
  }
  const start = wanted[1] ? Number(wanted[1]) : Math.max(0, size - Number(wanted[2]));
  const end = wanted[1] && wanted[2] ? Math.min(Number(wanted[2]), size - 1) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(body(start, end), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
  });
}
