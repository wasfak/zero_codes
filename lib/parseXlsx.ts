import * as XLSX from "xlsx";

export interface ParsedRow {
  ex: string;
  cod: string;
  name: string;
  ord: number | null;
  supplier: string;
  main: number | null;
  day55: number | null;
  branches: number | null;
  day120: number | null;
}

export interface ParseResult {
  rows: ParsedRow[];
  skipped: number; // rows missing cod
}

function toNumberOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

function toString(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

/**
 * Position-based column mapping (per user spec):
 *   A=ex, B=cod, C=name, D=ord, E=supplier,
 *   F=main, G=day55, H=branches, I=day120
 *
 * We skip the first row (assumed header) and read columns by their
 * zero-based index. Headers themselves are NOT inspected — order is fixed.
 */
export async function parseXlsxFile(file: File): Promise<ParseResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  if (!ws) return { rows: [], skipped: 0 };

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    blankrows: false,
    defval: "",
  });

  if (matrix.length === 0) return { rows: [], skipped: 0 };

  const rows: ParsedRow[] = [];
  let skipped = 0;

  // Skip row 0 (header). Start at index 1.
  for (let i = 1; i < matrix.length; i++) {
    const row = matrix[i];

    const cod = toString(row[1]); // column B
    if (!cod) {
      skipped++;
      continue;
    }

    rows.push({
      ex: toString(row[0]),       // A
      cod,                         // B
      name: toString(row[2]),     // C
      ord: toNumberOrNull(row[3]),// D
      supplier: toString(row[4]), // E
      main: toNumberOrNull(row[5]),    // F
      day55: toNumberOrNull(row[6]),   // G
      branches: toNumberOrNull(row[7]),// H
      day120: toNumberOrNull(row[8]),  // I
    });
  }

  return { rows, skipped };
}
