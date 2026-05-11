"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, X, Trash2, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { COLUMN_KEYS, COLUMN_LABELS, ColumnKey } from "@/lib/columns";
import { parseXlsxFile, ParsedRow } from "@/lib/parseXlsx";

type EditableRow = ParsedRow & { _localId: string };

function todayIso() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

const NUMERIC_KEYS = new Set<ColumnKey>(["ord", "main", "day55", "branches", "day120"]);

// Fixed widths per column so name/supplier never truncate
const COL_STYLES: Record<ColumnKey, React.CSSProperties> = {
  ex:       { width: 60,  minWidth: 60  },
  cod:      { width: 100, minWidth: 100 },
  name:     { width: 320, minWidth: 320 },
  ord:      { width: 80,  minWidth: 80  },
  supplier: { width: 200, minWidth: 200 },
  main:     { width: 90,  minWidth: 90  },
  day55:    { width: 90,  minWidth: 90  },
  branches: { width: 90,  minWidth: 90  },
  day120:   { width: 110, minWidth: 110 },
};

export default function UploadClient() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<EditableRow[]>([]);
  const [skipped, setSkipped] = useState(0);
  const [batchDate, setBatchDate] = useState<string>(todayIso());
  const [submitting, setSubmitting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      toast.error("Only .xlsx files are accepted");
      return;
    }
    try {
      const result = await parseXlsxFile(file);
      if (result.rows.length === 0) {
        toast.error("No valid rows found (rows must have a code in column B)");
        return;
      }
      setFileName(file.name);
      setRows(
        result.rows.map((r, i) => ({
          ...r,
          _localId: `${Date.now()}-${i}`,
        }))
      );
      setSkipped(result.skipped);
      toast.success(
        `Parsed ${result.rows.length} rows${result.skipped ? ` · skipped ${result.skipped}` : ""}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Parse failed";
      toast.error(msg);
    }
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r._localId !== id));
  };

  const updateCell = (id: string, key: ColumnKey, value: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r._localId !== id) return r;
        if (NUMERIC_KEYS.has(key)) {
          const n = value === "" ? null : Number(value);
          return { ...r, [key]: Number.isFinite(n) ? n : null };
        }
        return { ...r, [key]: value };
      })
    );
  };

  const reset = () => {
    setFileName(null);
    setRows([]);
    setSkipped(0);
    if (inputRef.current) inputRef.current.value = "";
  };

  const submit = async () => {
    if (rows.length === 0) {
      toast.error("No rows to save");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchDate,
          rows: rows.map(({ _localId, ...rest }) => rest),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      toast.success(`Saved ${data.inserted} rows for ${batchDate}`);
      reset();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Save failed";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const headerKeys = useMemo(() => COLUMN_KEYS, []);

  return (
    <div className="space-y-6">
      {rows.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Upload spreadsheet</CardTitle>
            <CardDescription>
              Drop an .xlsx file. Columns are read by position (A through I) —
              the first row is treated as the header and skipped.
              Rows without a code in column B are skipped.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              className={`group flex min-h-[260px] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed transition-colors ${
                dragOver
                  ? "border-primary bg-primary/5"
                  : "border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900/40"
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
              <Upload className="h-10 w-10 text-neutral-500 transition-transform group-hover:scale-110" />
              <div className="text-center">
                <p className="text-sm font-medium">Drag & drop your .xlsx here</p>
                <p className="text-xs text-muted-foreground">or click to browse</p>
              </div>
            </label>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5" />
                {fileName}
              </CardTitle>
              <CardDescription className="flex flex-wrap items-center gap-2">
                <Badge variant="success">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  {rows.length} rows ready
                </Badge>
                {skipped > 0 && (
                  <Badge variant="warning">
                    <AlertTriangle className="mr-1 h-3 w-3" />
                    {skipped} skipped (no code)
                  </Badge>
                )}
              </CardDescription>
            </div>
            <Button variant="ghost" size="icon" onClick={reset}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Batch date
                </label>
                <Input
                  type="date"
                  value={batchDate}
                  onChange={(e) => setBatchDate(e.target.value)}
                  className="w-44"
                />
              </div>
              <div className="ml-auto flex gap-2">
                <Button variant="outline" onClick={reset} disabled={submitting}>
                  Cancel
                </Button>
                <Button onClick={submit} disabled={submitting}>
                  {submitting ? "Saving…" : `Save ${rows.length} rows`}
                </Button>
              </div>
            </div>

            <div className="overflow-auto rounded-lg border border-neutral-800">
              <table className="w-full text-sm" style={{ minWidth: "1100px" }}>
                <thead className="bg-neutral-900/60 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    {headerKeys.map((k) => (
                      <th
                        key={k}
                        className="px-3 py-2 text-center font-medium whitespace-nowrap"
                        style={COL_STYLES[k]}
                      >
                        {COLUMN_LABELS[k]}
                      </th>
                    ))}
                    <th className="px-3 py-2 w-10" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr
                      key={row._localId}
                      className={`border-t border-neutral-800 ${
                        idx % 2 === 0 ? "bg-transparent" : "bg-neutral-900/30"
                      }`}
                    >
                      {headerKeys.map((k) => {
                        const isNum = NUMERIC_KEYS.has(k);
                        const isRtl = k === "name" || k === "supplier";
                        const rawVal = row[k];
                        const displayVal = isNum && typeof rawVal === "number"
                          ? parseFloat(rawVal.toFixed(2))
                          : (rawVal ?? "");
                        return (
                          <td key={k} className="p-1" style={COL_STYLES[k]}>
                            <input
                              dir={isRtl ? "rtl" : "ltr"}
                              type={isNum ? "number" : "text"}
                              step="any"
                              value={displayVal as string | number}
                              onChange={(e) =>
                                updateCell(row._localId, k, e.target.value)
                              }
                              className="w-full rounded-sm bg-transparent px-2 py-1.5 text-sm text-center outline-none focus:bg-neutral-900 focus:ring-1 focus:ring-primary/50"
                            />
                          </td>
                        );
                      })}
                      <td className="px-2 text-center w-10">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => removeRow(row._localId)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
