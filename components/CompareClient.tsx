"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { toast } from "sonner";
import {
  Search,
  Loader2,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ArrowRight,
  PackageCheck,
  EyeOff,
  Eye,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { COLUMN_KEYS, COLUMN_LABELS, ColumnKey } from "@/lib/columns";
import { OrderCell, OrderState } from "./OrderCell";

type SortDir = "asc" | "desc";

interface Entry {
  _id: string;
  ex: string;
  cod: string;
  name: string;
  ord: number | null;
  supplier: string;
  main: number | null;
  day55: number | null;
  branches: number | null;
  day120: number | null;
  batchDate: string;
  uploadedAt: string;
  order: OrderState | null;
}

interface DisplayRow extends Entry {
  alreadyOrdered: boolean;
  alreadyOrderedFrom?: string;
}

const NUMERIC_KEYS = new Set<ColumnKey>([
  "ord",
  "main",
  "day55",
  "branches",
  "day120",
]);

const COL_W: Record<ColumnKey | "status" | "batchDate" | "order", number> = {
  status: 140,
  ex: 56,
  cod: 90,
  name: 280,
  ord: 72,
  supplier: 170,
  main: 82,
  day55: 82,
  branches: 82,
  day120: 95,
  batchDate: 100,
  order: 190,
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function fmtNum(n: number | null | undefined) {
  if (n === null || n === undefined) return "—";
  return parseFloat(n.toFixed(2)).toLocaleString();
}

function SortIcon({
  col,
  sortCol,
  sortDir,
}: {
  col: string;
  sortCol: string | null;
  sortDir: SortDir;
}) {
  if (sortCol !== col)
    return <ChevronsUpDown className="inline ml-0.5 h-3 w-3 opacity-25" />;
  return sortDir === "asc" ? (
    <ChevronUp className="inline ml-0.5 h-3 w-3 text-primary" />
  ) : (
    <ChevronDown className="inline ml-0.5 h-3 w-3 text-primary" />
  );
}

function ColHead({
  label,
  col,
  sortCol,
  sortDir,
  onSort,
  width,
}: {
  label: string;
  col: string;
  sortCol: string | null;
  sortDir: SortDir;
  onSort: (c: string) => void;
  width: number;
}) {
  return (
    <div
      onClick={() => onSort(col)}
      className="flex-shrink-0 flex items-center justify-center gap-0.5 px-2 py-2.5 text-center text-xs font-medium uppercase tracking-wide text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors whitespace-nowrap"
      style={{ width, minWidth: width }}
    >
      {label}
      <SortIcon col={col} sortCol={sortCol} sortDir={sortDir} />
    </div>
  );
}

async function fetchBatch(dateIso: string): Promise<Entry[]> {
  const params = new URLSearchParams();
  params.set("filterType", "date");
  params.set("dateFrom", dateIso);
  params.set("dateTo", dateIso);
  const res = await fetch(`/api/entries?${params.toString()}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Fetch failed");
  return data.entries as Entry[];
}

export default function CompareClient() {
  const [workingDate, setWorkingDate] = useState("");
  const [referenceDate, setReferenceDate] = useState("");

  const [workingRows, setWorkingRows] = useState<Entry[]>([]);
  const [orderedCodes, setOrderedCodes] = useState<Map<string, string>>(
    new Map(),
  ); // cod -> source

  const [loading, setLoading] = useState(false);
  const [hasRun, setHasRun] = useState(false);

  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const [hideOrdered, setHideOrdered] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  const runCompare = async () => {
    if (!workingDate || !referenceDate) {
      toast.error("Pick both dates first");
      return;
    }
    setLoading(true);
    try {
      const [working, reference] = await Promise.all([
        fetchBatch(workingDate),
        fetchBatch(referenceDate),
      ]);

      // Build map of cod -> order source from any ordered items in the reference batch
      const map = new Map<string, string>();
      for (const r of reference) {
        if (r.order !== null && r.cod) {
          map.set(r.cod, r.order.from);
        }
      }

      setWorkingRows(working);
      setOrderedCodes(map);
      setHasRun(true);

      if (working.length === 0) {
        toast.warning(`No rows for working date ${workingDate}`);
      } else {
        toast.success(
          `Loaded ${working.length} rows · ${map.size} codes already ordered`,
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Compare failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (col: string) => {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  const onOrderChange = (entryId: string, next: OrderState | null) => {
    setWorkingRows((prev) =>
      prev.map((e) => (e._id === entryId ? { ...e, order: next } : e)),
    );
  };

  // Decorate rows + optionally hide
  const decoratedRows = useMemo<DisplayRow[]>(() => {
    const decorated = workingRows.map<DisplayRow>((r) => {
      const ref = orderedCodes.get(r.cod);
      return {
        ...r,
        alreadyOrdered: ref !== undefined,
        alreadyOrderedFrom: ref,
      };
    });
    return hideOrdered ? decorated.filter((r) => !r.alreadyOrdered) : decorated;
  }, [workingRows, orderedCodes, hideOrdered]);

  const sortedRows = useMemo(() => {
    if (!sortCol) return decoratedRows;
    return [...decoratedRows].sort((a, b) => {
      if (sortCol === "status") {
        const av = a.alreadyOrdered ? 1 : 0;
        const bv = b.alreadyOrdered ? 1 : 0;
        return sortDir === "asc" ? av - bv : bv - av;
      }
      const av = (a as unknown as Record<string, unknown>)[sortCol];
      const bv = (b as unknown as Record<string, unknown>)[sortCol];
      if (sortCol === "batchDate") {
        const diff =
          new Date(av as string).getTime() - new Date(bv as string).getTime();
        return sortDir === "asc" ? diff : -diff;
      }
      if (typeof av === "number" || typeof bv === "number") {
        const an = (av ?? -Infinity) as number;
        const bn = (bv ?? -Infinity) as number;
        return sortDir === "asc" ? an - bn : bn - an;
      }
      const cmp = String(av ?? "")
        .toLowerCase()
        .localeCompare(String(bv ?? "").toLowerCase(), undefined, {
          numeric: true,
        });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [decoratedRows, sortCol, sortDir]);

  const rowVirtualizer = useVirtualizer({
    count: sortedRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 44,
    overscan: 12,
  });

  const alreadyOrderedCount = useMemo(
    () => decoratedRows.filter((r) => r.alreadyOrdered).length,
    [decoratedRows],
  );

  const totalWidth = Object.values(COL_W).reduce((s, w) => s + w, 0);

  return (
    <div className="space-y-6">
      {/* Filter card */}
      <Card>
        <CardHeader>
          <CardTitle>Compare with previous orders</CardTitle>
          <CardDescription>
            Pick a working sheet and a reference sheet. Items you already
            ordered in the reference will be marked here, so you don&apos;t
            re-order them.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Working sheet date
              </label>
              <Input
                type="date"
                value={workingDate}
                onChange={(e) => setWorkingDate(e.target.value)}
                className="w-44"
              />
            </div>

            <ArrowRight className="mb-2.5 h-4 w-4 text-muted-foreground" />

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Reference sheet (already-ordered)
              </label>
              <Input
                type="date"
                value={referenceDate}
                onChange={(e) => setReferenceDate(e.target.value)}
                className="w-44"
              />
            </div>

            <Button onClick={runCompare} disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Compare
            </Button>

            {hasRun && (
              <Button
                variant="outline"
                onClick={() => setHideOrdered((v) => !v)}
                className="ml-auto"
              >
                {hideOrdered ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
                {hideOrdered ? "Show already-ordered" : "Hide already-ordered"}
              </Button>
            )}
          </div>

          {hasRun && (
            <div className="flex items-center gap-2">
              <Badge variant="outline">{sortedRows.length} rows shown</Badge>
              {alreadyOrderedCount > 0 && (
                <Badge variant="warning">
                  <PackageCheck className="mr-1 h-3 w-3" />
                  {alreadyOrderedCount} already ordered
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table card */}
      {hasRun && (
        <Card>
          <CardContent className="p-0 overflow-hidden rounded-xl">
            <div className="overflow-auto" style={{ maxHeight: "65vh" }}>
              <div style={{ width: totalWidth, minWidth: totalWidth }}>
                {/* Sticky header */}
                <div className="sticky top-0 z-20 flex border-b border-neutral-800 bg-neutral-950">
                  <ColHead
                    label="Status"
                    col="status"
                    sortCol={sortCol}
                    sortDir={sortDir}
                    onSort={handleSort}
                    width={COL_W.status}
                  />
                  {COLUMN_KEYS.map((k) => (
                    <ColHead
                      key={k}
                      label={COLUMN_LABELS[k]}
                      col={k}
                      sortCol={sortCol}
                      sortDir={sortDir}
                      onSort={handleSort}
                      width={COL_W[k]}
                    />
                  ))}
                  <ColHead
                    label="Date"
                    col="batchDate"
                    sortCol={sortCol}
                    sortDir={sortDir}
                    onSort={handleSort}
                    width={COL_W.batchDate}
                  />
                  <div
                    className="flex-shrink-0 flex items-center justify-center px-2 py-2.5 text-xs font-medium uppercase tracking-wide text-muted-foreground whitespace-nowrap"
                    style={{ width: COL_W.order, minWidth: COL_W.order }}
                  >
                    Order
                  </div>
                </div>

                {/* Virtualized rows */}
                <div
                  ref={scrollRef}
                  style={{ overflowY: "auto", overflowX: "hidden" }}
                >
                  {sortedRows.length === 0 ? (
                    <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : null}
                      {loading ? "Loading…" : "No rows match"}
                    </div>
                  ) : (
                    <div
                      style={{
                        height: rowVirtualizer.getTotalSize(),
                        position: "relative",
                      }}
                    >
                      {rowVirtualizer.getVirtualItems().map((vRow) => {
                        const entry = sortedRows[vRow.index];
                        const dim = entry.alreadyOrdered;
                        return (
                          <div
                            key={entry._id}
                            className={`absolute left-0 flex items-center border-b border-neutral-900 transition-colors ${
                              dim
                                ? "bg-amber-950/10 opacity-50 hover:opacity-70"
                                : `hover:bg-neutral-900/60 ${
                                    vRow.index % 2 === 0
                                      ? "bg-transparent"
                                      : "bg-neutral-900/20"
                                  }`
                            }`}
                            style={{
                              top: vRow.start,
                              height: vRow.size,
                              width: totalWidth,
                            }}
                          >
                            {/* Status column */}
                            <div
                              className="flex-shrink-0 flex items-center justify-center px-2"
                              style={{
                                width: COL_W.status,
                                minWidth: COL_W.status,
                              }}
                            >
                              {dim ? (
                                <Badge
                                  variant="warning"
                                  className="gap-1 whitespace-nowrap"
                                >
                                  <PackageCheck className="h-3 w-3" />
                                  <span dir="rtl" className="text-[10px]">
                                    {entry.alreadyOrderedFrom}
                                  </span>
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] opacity-60"
                                >
                                  New
                                </Badge>
                              )}
                            </div>

                            {/* Data columns */}
                            {COLUMN_KEYS.map((k) => {
                              const isNum = NUMERIC_KEYS.has(k);
                              const isRtl = k === "name" || k === "supplier";
                              const val = entry[k];
                              return (
                                <div
                                  key={k}
                                  className="flex-shrink-0 px-2 text-center text-sm"
                                  style={{
                                    width: COL_W[k],
                                    minWidth: COL_W[k],
                                  }}
                                  title={String(val ?? "")}
                                >
                                  <span
                                    className={`block w-full truncate ${isNum ? "tabular-nums" : ""}`}
                                    dir={isRtl ? "rtl" : "ltr"}
                                  >
                                    {isNum
                                      ? fmtNum(val as number | null)
                                      : String(val ?? "") || (
                                          <span className="text-neutral-600">
                                            —
                                          </span>
                                        )}
                                  </span>
                                </div>
                              );
                            })}

                            {/* Date */}
                            <div
                              className="flex-shrink-0 px-2 text-center text-xs text-muted-foreground tabular-nums"
                              style={{
                                width: COL_W.batchDate,
                                minWidth: COL_W.batchDate,
                              }}
                            >
                              {fmtDate(entry.batchDate)}
                            </div>

                            {/* Order cell */}
                            <div
                              className="flex-shrink-0 flex items-center justify-center px-2"
                              style={{
                                width: COL_W.order,
                                minWidth: COL_W.order,
                              }}
                            >
                              <OrderCell
                                entryId={entry._id}
                                order={entry.order}
                                onChange={(next) =>
                                  onOrderChange(entry._id, next)
                                }
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
