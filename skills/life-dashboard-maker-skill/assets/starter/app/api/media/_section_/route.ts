import type { NextRequest } from "next/server";
import { findSection, isRequestOpen } from "@/lib/access";
import { imageResponse, videoResponse } from "@/lib/images";
import { feedFile } from "@/lib/readers";

// Photos and videos of a feed: ?post=<folder>&file=<name>&size=small|large.
// Asks for the same passcode as the page - a photo's address alone opens
// nothing.
export async function GET(request: NextRequest, { params }: { params: Promise<{ section: string }> }) {
  const section = findSection((await params).section);
  if (section?.template !== "feed") return new Response("Not found", { status: 404 });
  if (!isRequestOpen(request, section)) return new Response("Locked", { status: 401 });
  const query = request.nextUrl.searchParams;
  const found = feedFile(section, query.get("post") ?? "", query.get("file") ?? "");
  if (!found) return new Response("Not found", { status: 404 });
  try {
    if (found.video) return await videoResponse(found.path, request.headers.get("range"));
    return await imageResponse(found.path, query.get("size") === "small" ? 640 : 1400);
  } catch {
    return new Response("This file can't be shown", { status: 415 });
  }
}
