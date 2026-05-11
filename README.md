# Price Sheet Tracker

Next.js 16.2 (App Router) + MongoDB + Mongoose + shadcn/ui. Dark-only.

## What this archive contains

All the application code — components, API routes, models, styles. It assumes you've already scaffolded a Next.js project with the dependencies listed below.

```
app/
├── api/entries/route.ts                 # POST insert batch, GET list/filter
├── api/entries/[id]/order/route.ts      # PATCH set/clear order status
├── upload/page.tsx                      # /upload route
├── records/page.tsx                     # /records route
├── page.tsx                             # Landing
├── layout.tsx                           # Root layout (dark)
└── globals.css                          # CSS variables (shadcn dark theme)
components/
├── UploadClient.tsx                     # Drag-drop, parse, preview, edit, save
├── RecordsClient.tsx                    # Tabbed filter + virtualized table
├── OrderCell.tsx                        # Per-row "ordered from" dropdown
├── Navbar.tsx
└── ui/                                  # shadcn primitives (button, input, card, tabs, dropdown, badge, toaster)
lib/
├── mongodb.ts                           # Mongoose connection cache
├── columns.ts                           # Column keys, Arabic labels, header matching, ORDER_SOURCES
├── parseXlsx.ts                         # Client-side .xlsx parsing
└── utils.ts                             # cn helper
models/
└── PriceEntry.ts                        # Mongoose schema
tailwind.config.ts
```

## Required dependencies

```bash
npm install mongoose xlsx sonner lucide-react \
  @radix-ui/react-slot @radix-ui/react-tabs @radix-ui/react-dropdown-menu \
  class-variance-authority clsx tailwind-merge tailwindcss-animate \
  @tanstack/react-virtual
```

## .env.local

```
MONGODB_URI=mongodb://localhost:27017/price-tracker
```

## tsconfig path alias

Make sure your `tsconfig.json` has:
```json
{ "compilerOptions": { "paths": { "@/*": ["./*"] } } }
```

## Behavior summary

- **Upload** (`/upload`): drop an .xlsx → headers matched by text (Arabic or English) → preview table with editable cells and remove buttons → pick a batch date (defaults to today) → save. Rows without `cod` are skipped silently with a count.
- **Records** (`/records`): single-active-filter tabs (Date range / Code / Name). Virtualized table shows full history. Each row has a "Mark ordered" dropdown with فارما / سينا / شركتها / didn't find. Timestamp shows next to the badge; can be cleared.
- **Append-only**: re-uploading on a day that already has data appends new rows (per your spec).
- **Dark only**: no theme toggle.

## Data model

```ts
PriceEntry {
  ex, cod (required, indexed), name (indexed), ord,
  supplier, main, day55, roe, day120,
  batchDate (UTC midnight, indexed),
  uploadedAt,
  order: { from: "فارما"|"سينا"|"شركتها"|"didn't find", orderedAt } | null
}
```

## Header matching

`lib/columns.ts` → `HEADER_ALIASES`. Normalizes (lowercase, collapses whitespace, strips Arabic diacritics) and compares against known aliases for each key. If a header in your sheet isn't matched, the unmatched columns are surfaced as a warning badge on the upload preview — add the alias there.

## Notes

- xlsx is parsed client-side (no upload bandwidth for the file itself).
- Filter limit is 5000 rows per query (configurable in `app/api/entries/route.ts`).
- The `name` Mongoose text index is created but not used by the regex filter; left in for future full-text search.
