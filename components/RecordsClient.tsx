"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { toast } from "sonner";
import {
  Search,
  Loader2,
  Calendar,
  Hash,
  Type,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  PackageCheck,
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { COLUMN_KEYS, COLUMN_LABELS, ColumnKey } from "@/lib/columns";
import { OrderCell, OrderState } from "./OrderCell";

type FilterType = "date" | "code" | "name" | "ordered";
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

const NUMERIC_KEYS = new Set<ColumnKey>([
  "ord",
  "main",
  "day55",
  "branches",
  "day120",
]);

// Column widths — name is wide, numbers are compact
const COL_W: Record<ColumnKey | "batchDate" | "order", number> = {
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

export default function RecordsClient() {
  const [tab, setTab] = useState<FilterType>("date");
  const [codeValue, setCodeValue] = useState("");
  const [nameValue, setNameValue] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();

      if (tab === "ordered") {
        // fetch all, filter client-side
        params.set("filterType", "date");
      } else {
        params.set("filterType", tab);
        if (tab === "date") {
          if (dateFrom) params.set("dateFrom", dateFrom);
          if (dateTo) params.set("dateTo", dateTo);
        } else if (tab === "code" && codeValue.trim()) {
          params.set("value", codeValue.trim());
        } else if (tab === "name" && nameValue.trim()) {
          params.set("value", nameValue.trim());
        }
      }

      const res = await fetch(`/api/entries?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Fetch failed");
      setEntries(data.entries);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Fetch failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []); // eslint-disable-line

  const handleSort = (col: string) => {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  // For "ordered" tab, filter client-side to only ordered entries
  const filteredEntries = useMemo(() => {
    if (tab === "ordered") return entries.filter((e) => e.order !== null);
    return entries;
  }, [entries, tab]);

  const sortedEntries = useMemo(() => {
    if (!sortCol) return filteredEntries;
    return [...filteredEntries].sort((a, b) => {
      const av = (a as unknown as Record<string, unknown>)[sortCol];
      const bv = (b as unknown as Record<string, unknown>)[sortCol];

      if (sortCol === "batchDate") {
        const diff =
          new Date(av as string).getTime() - new Date(bv as string).getTime();
        return sortDir === "asc" ? diff : -diff;
      }
      if (sortCol === "orderedAt") {
        const ao = a.order?.orderedAt ?? "";
        const bo = b.order?.orderedAt ?? "";
        const diff = new Date(ao).getTime() - new Date(bo).getTime();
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
  }, [filteredEntries, sortCol, sortDir]);

  const onOrderChange = (entryId: string, next: OrderState | null) => {
    setEntries((prev) =>
      prev.map((e) => (e._id === entryId ? { ...e, order: next } : e)),
    );
  };

  const rowVirtualizer = useVirtualizer({
    count: sortedEntries.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 44,
    overscan: 12,
  });

  const totalOrdered = useMemo(
    () => entries.filter((e) => e.order !== null).length,
    [entries],
  );

  // Total row width so inner divs match exactly
  const totalWidth = Object.values(COL_W).reduce((s, w) => s + w, 0);

  return (
    <div className="space-y-6">
      {/* Filter card */}
      <Card>
        <CardHeader>
          <CardTitle>Browse records</CardTitle>
          <CardDescription>
            Filter by one criterion at a time. Click any column header to sort.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs
            value={tab}
            onValueChange={(v) => {
              setTab(v as FilterType);
            }}
          >
            <TabsList>
              <TabsTrigger value="date" className="gap-1.5">
                <Calendar className="h-3.5 w-3.5" /> Date
              </TabsTrigger>
              <TabsTrigger value="code" className="gap-1.5">
                <Hash className="h-3.5 w-3.5" /> Code
              </TabsTrigger>
              <TabsTrigger value="name" className="gap-1.5">
                <Type className="h-3.5 w-3.5" /> Name
              </TabsTrigger>
              <TabsTrigger value="ordered" className="gap-1.5">
                <PackageCheck className="h-3.5 w-3.5" /> Ordered
              </TabsTrigger>
            </TabsList>

            <TabsContent value="date" className="mt-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    From
                  </label>
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-44"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    To
                  </label>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-44"
                  />
                </div>
                <Button onClick={fetchEntries} disabled={loading}>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  Search
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="code" className="mt-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[240px] space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Code contains
                  </label>
                  <Input
                    placeholder="e.g. 125708"
                    value={codeValue}
                    onChange={(e) => setCodeValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && fetchEntries()}
                  />
                </div>
                <Button onClick={fetchEntries} disabled={loading}>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  Search
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="name" className="mt-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[240px] space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Name contains
                  </label>
                  <Input
                    placeholder="e.g. OLANZAPINE"
                    value={nameValue}
                    onChange={(e) => setNameValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && fetchEntries()}
                  />
                </div>
                <Button onClick={fetchEntries} disabled={loading}>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  Search
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="ordered" className="mt-4">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-sm text-muted-foreground">
                  Showing all items that have been marked as ordered.
                </p>
                <Button
                  onClick={fetchEntries}
                  disabled={loading}
                  variant="outline"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  Refresh
                </Button>
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex items-center gap-2">
            <Badge variant="outline">{sortedEntries.length} rows</Badge>
            {totalOrdered > 0 && (
              <Badge variant="success">
                <PackageCheck className="mr-1 h-3 w-3" />
                {totalOrdered} ordered
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Table card */}
      <Card>
        <CardContent className="p-0 overflow-hidden rounded-xl">
          {/*
            Single scrollable container — handles BOTH horizontal and vertical scroll.
            The header and rows share the same scroll parent so they stay in sync.
          */}
          <div className="overflow-auto" style={{ maxHeight: "65vh" }}>
            <div style={{ width: totalWidth, minWidth: totalWidth }}>
              {/* Sticky header */}
              <div className="sticky top-0 z-20 flex border-b border-neutral-800 bg-neutral-950">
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
                {/* Order header — not sortable */}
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
                {sortedEntries.length === 0 ? (
                  <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : null}
                    {loading ? "Loading…" : "No records found"}
                  </div>
                ) : (
                  <div
                    style={{
                      height: rowVirtualizer.getTotalSize(),
                      position: "relative",
                    }}
                  >
                    {rowVirtualizer.getVirtualItems().map((vRow) => {
                      const entry = sortedEntries[vRow.index];
                      return (
                        <div
                          key={entry._id}
                          className={`absolute left-0 flex items-center border-b border-neutral-900 hover:bg-neutral-900/60 transition-colors ${
                            vRow.index % 2 === 0
                              ? "bg-transparent"
                              : "bg-neutral-900/20"
                          }`}
                          style={{
                            top: vRow.start,
                            height: vRow.size,
                            width: totalWidth,
                          }}
                        >
                          {/* Data columns */}
                          {COLUMN_KEYS.map((k) => {
                            const isNum = NUMERIC_KEYS.has(k);
                            const isRtl = k === "name" || k === "supplier";
                            const val = entry[k];
                            return (
                              <div
                                key={k}
                                className="flex-shrink-0 px-2 text-center text-sm"
                                style={{ width: COL_W[k], minWidth: COL_W[k] }}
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
    </div>
  );
}
