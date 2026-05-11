"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ORDER_SOURCES, OrderSource } from "@/lib/columns";

export interface OrderState {
  from: OrderSource;
  orderedAt: string; // ISO
}

interface Props {
  entryId: string;
  order: OrderState | null;
  onChange: (next: OrderState | null) => void;
}

function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function OrderCell({ entryId, order, onChange }: Props) {
  const [busy, setBusy] = useState(false);

  const setOrder = async (from: OrderSource | null) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/entries/${entryId}/order`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Update failed");
      onChange(data.entry.order ?? null);
      toast.success(from === null ? "Order cleared" : `Marked: ${from}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Update failed";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="sm"
            variant={order ? "secondary" : "outline"}
            disabled={busy}
            className="h-7 gap-1.5 px-2 text-xs"
          >
            {order ? (
              <>
                <span dir="rtl" className="font-medium">
                  {order.from}
                </span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </>
            ) : (
              <>
                Mark ordered
                <ChevronDown className="h-3 w-3 opacity-60" />
              </>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {ORDER_SOURCES.map((src) => (
            <DropdownMenuItem
              key={src}
              onSelect={() => setOrder(src)}
              className={src === "didn't find" ? "" : "justify-end"}
              dir={src === "didn't find" ? "ltr" : "rtl"}
            >
              {src}
            </DropdownMenuItem>
          ))}
          {order && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setOrder(null)}>
                <X className="mr-2 h-3.5 w-3.5" />
                Clear
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {order && (
        <Badge variant="outline" className="text-[10px] text-muted-foreground">
          {fmtTime(order.orderedAt)}
        </Badge>
      )}
    </div>
  );
}
