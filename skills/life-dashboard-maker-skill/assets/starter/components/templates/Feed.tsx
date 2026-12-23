"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, GalleryVertical, Grid3x3, Play } from "lucide-react";

export interface FeedItem {
  id: string;
  date: string;
  text: string;
  media: { url: string; video: boolean }[];
}

// Only a few posts are on the page at first, more follow while scrolling:
// a hundred posts with their photos at once is what makes a phone crawl.
const BATCH = 6;

export function FeedView({ items }: { items: FeedItem[] }) {
  const [grid, setGrid] = useState(false);
  const [start, setStart] = useState<string | null>(null);
  const [count, setCount] = useState(BATCH);
  const end = useRef<HTMLDivElement>(null);
  const needed = Math.max(count, items.findIndex((p) => p.id === start) + BATCH);
  const more = !grid && needed < items.length;

  useEffect(() => {
    if (!more || !end.current) return;
    const observer = new IntersectionObserver((seen) => seen.some((s) => s.isIntersecting) && setCount(needed + BATCH), { rootMargin: "1200px" });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [more, needed]);

  useEffect(() => {
    if (!grid && start) document.getElementById(start)?.scrollIntoView({ block: "start" });
  }, [grid, start]);

  const tab = (on: boolean) => `flex h-10 w-14 items-center justify-center rounded-full ${on ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`;
  return (
    <div>
      {grid ? (
        <div className="grid grid-cols-3 gap-1">
          {items.map((post) => (
            <button
              key={post.id}
              type="button"
              aria-label={`Open the post from ${post.date}`}
              onClick={() => {
                setStart(post.id);
                setGrid(false);
              }}
              className="relative aspect-[4/5] overflow-hidden rounded-md bg-slate-100 text-left"
            >
              {!post.media[0] ? (
                <span className="block p-3">
                  <span className="line-clamp-6 text-xs text-slate-700">{post.text}</span>
                </span>
              ) : post.media[0].video ? (
                <span className="flex h-full items-center justify-center text-slate-500">
                  <Play className="h-8 w-8" />
                </span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- our own locked, resized route
                <img src={`${post.media[0].url}&size=small`} alt="" loading="lazy" className="h-full w-full object-cover" />
              )}
            </button>
          ))}
        </div>
      ) : (
        <div className="mx-auto max-w-[470px] space-y-6">
          {items.slice(0, needed).map((post) => (
            <Post key={post.id} post={post} />
          ))}
          {more && <div ref={end} className="h-px" />}
        </div>
      )}
      <div className="pointer-events-none sticky bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 mt-6 flex justify-center">
        <div role="group" aria-label="View" className="glass pointer-events-auto flex gap-1 rounded-full border border-slate-200 p-1 shadow-md">
          <button type="button" aria-label="Posts" aria-pressed={!grid} onClick={() => setGrid(false)} className={tab(!grid)}>
            <GalleryVertical className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Grid"
            aria-pressed={grid}
            onClick={() => {
              setStart(null);
              setGrid(true);
              window.scrollTo({ top: 0 });
            }}
            className={tab(grid)}
          >
            <Grid3x3 className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function Post({ post }: { post: FeedItem }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const total = post.media.length;
  const long = post.text.length > 220 || post.text.split("\n").length > 4;
  const go = (to: number) => track.current?.scrollTo({ left: to * track.current.clientWidth, behavior: "smooth" });
  const arrow = "absolute top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-slate-900 shadow-sm sm:flex";

  return (
    <article id={post.id} className="scroll-mt-20 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:scroll-mt-4">
      <h2 className="px-4 py-3 font-sans text-sm font-semibold tracking-normal text-slate-900">{post.date}</h2>
      {total > 0 && (
        <div className="relative aspect-[4/5] bg-slate-100">
          <div
            ref={track}
            onScroll={(e) => {
              const now = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth);
              if (now === index) return;
              setIndex(now);
              e.currentTarget.querySelectorAll("video").forEach((v) => v.pause());
            }}
            className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto"
          >
            {post.media.map((item, i) => (
              <div key={item.url} className="h-full w-full shrink-0 snap-center">
                {/* Only the photo on show and the next one are fetched. */}
                {i > index + 1 ? null : item.video ? (
                  <video src={item.url} controls playsInline preload={i === index ? "metadata" : "none"} className="h-full w-full bg-black object-contain" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- our own locked, resized route
                  <img src={`${item.url}&size=large`} alt={`Photo ${i + 1} of ${total}`} loading="lazy" className="h-full w-full object-cover" />
                )}
              </div>
            ))}
          </div>
          {total > 1 && (
            <>
              <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
                {index + 1}/{total}
              </span>
              {index > 0 && (
                <button type="button" aria-label="Previous photo" onClick={() => go(index - 1)} className={`${arrow} left-2`}>
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
              {index < total - 1 && (
                <button type="button" aria-label="Next photo" onClick={() => go(index + 1)} className={`${arrow} right-2`}>
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </>
          )}
        </div>
      )}
      {post.text && (
        <div className="px-4 py-3">
          <p className={`whitespace-pre-line text-sm leading-relaxed text-slate-700 ${long && !open ? "line-clamp-4" : ""}`}>{post.text}</p>
          {long && (
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1 text-sm font-medium text-slate-500 hover:text-slate-900">
              {open ? "less" : "more"}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
