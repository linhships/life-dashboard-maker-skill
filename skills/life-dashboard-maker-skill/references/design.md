# Design

## The look

Calm, warm and printed rather than techy: a cream page, near-white cards, dark green-charcoal ink, serif headings, sans text. Three looks ship with it, chosen under Settings and remembered per device:

- **Editorial** (default): cream, forest green, terracotta, serif headings, big soft corners.
- **Haven**: quieter cream, teal and lavender.
- **Neobrutal**: flat bold colour, black borders, hard shadows, sharp corners, no serif.

## How themes work

Components use ordinary Tailwind classes. `app/globals.css` redefines what the class names mean: `slate` is a warm grey-beige, `blue` is the accent (forest green), `white` is the card colour. A theme is one block of values, and no component knows which is on. Therefore:

- Never write a colour into a component (`#2f6b4f`, `bg-[#…]`, `bg-black`). Use the names: `bg-white` for cards, `bg-slate-50` page, `border-slate-200` hairlines, `text-slate-900` / `700` / `500` for main, body and secondary text, `blue-600` for links and the one main button, `emerald` good, `amber` soon, `rose` urgent or falling.
- No `dark:` classes. A dark theme would be a fourth block.

**Making their own look:** change the first block's values. Start from one or two colours they love (a photo, a room, a book cover), take page, ink and accent from it, then derive the rest. Keep `slate-50` equal to the page colour, cards visibly lighter than the page, and at least 4.5:1 contrast for `slate-500` and `blue-600` on both page and card; pretty beige-on-cream text is unreadable in sunlight. Compute the contrast, don't judge it by eye. Then update the swatch in `components/ThemePicker.tsx`. A new theme instead of a changed one: a new block, plus an entry in `lib/themePrefs.ts` and the picker.

## The pieces

From `components/ui.tsx`: `Card`, `Kpi`, `IconBadge`, `Pager`, `Markdown`, `Empty`. Use these before inventing any.

- Page: `max-w-6xl`, heading `text-3xl sm:text-4xl`, one line of description (both come from `SectionFrame`).
- Card: `rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm`. Don't put cards inside cards; inside a card, separate with a hairline or space.
- Chips, tabs and round buttons: `rounded-full`. Chosen is `bg-slate-900 text-white`.
- Small print is 12px; nothing smaller except capitals (11px).
- Numbers in columns: `tabular-nums`.
- Icons from lucide, 18px in the menu, 20px in badges, one per section.

## Rules learned from daily use

- **What is today comes first.** The home page answers "what's on, what's for dinner" without a tap. The calendar opens on today.
- **Leave things out.** Notes, sources, reasoning and file names belong in the file, not on the page. When someone says "I don't read that", remove it.
- **One column per person** beats one list with names in it.
- **Words with colours.** "2 days", "+£330", not just a red or green dot.
- **Portrait photos, 4:5, cropped to fill.** Mixed shapes make a feed restless. Scans and drawings are the exception: show those whole.
- **Long captions fold** behind "more" after four lines.
- **No layout jumps:** give pictures and charts their size before they load.
- **Nothing moves by itself.** Motion answers a touch, takes 0.2 seconds at most, and respects the system's "reduce motion".

## Phone

- Check at 390px wide: nothing scrolls sideways, except strips meant to.
- A wide table becomes a card per row (see the `table` template).
- Tap targets 40px or more. The menu is a drawer; inside a page, a floating bar at the bottom centre works like people know from other apps.
- Text fields at least 16px, or iPhones zoom in and stay there (handled in `globals.css`).
- Pressed buttons fade, they don't shrink: a wide button that shrinks moves out from under the finger and the tap is lost.
- Something fixed at the bottom needs `env(safe-area-inset-bottom)` and must not cover the last line.
