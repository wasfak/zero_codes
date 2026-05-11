// Column keys used throughout the app — position-matched from xlsx
// (column A through I, always in this fixed order).
export const COLUMN_KEYS = [
  "ex",       // A
  "cod",      // B
  "name",     // C
  "ord",      // D
  "supplier", // E
  "main",     // F
  "day55",    // G
  "branches", // H  (renamed from "roe")
  "day120",   // I
] as const;

export type ColumnKey = (typeof COLUMN_KEYS)[number];

// Display labels — Arabic for data columns, English for ID-style columns.
export const COLUMN_LABELS: Record<ColumnKey, string> = {
  ex: "E.X.P",
  cod: "code",
  name: "اسم الصنف",
  ord: "Order",
  supplier: "الموردين",
  main: "الرئيسى",
  day55: "بيع 55 يوم",
  branches: "الفروع",
  day120: "بيع 120 يوم",
};

export const ORDER_SOURCES = ["فارما", "سينا", "شركتها", "didn't find"] as const;
export type OrderSource = (typeof ORDER_SOURCES)[number];

/** Strip time component — store batch date as UTC midnight of the chosen day. */
export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setUTCHours(0, 0, 0, 0);
  return x;
}
