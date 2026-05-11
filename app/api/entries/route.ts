import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { PriceEntry } from "@/models/PriceEntry";
import { startOfDay } from "@/lib/columns";

export const dynamic = "force-dynamic";

interface IncomingRow {
  ex?: string;
  cod: string;
  name?: string;
  ord?: number | null;
  supplier?: string;
  main?: number | null;
  day55?: number | null;
  branches?: number | null;
  day120?: number | null;
}

interface BatchPayload {
  batchDate: string; // ISO
  rows: IncomingRow[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BatchPayload;
    if (!body?.batchDate || !Array.isArray(body.rows)) {
      return NextResponse.json(
        { error: "Invalid payload" },
        { status: 400 }
      );
    }

    const batchDate = startOfDay(new Date(body.batchDate));
    const uploadedAt = new Date();

    const cleaned = body.rows
      .filter((r) => r && typeof r.cod === "string" && r.cod.trim() !== "")
      .map((r) => ({
        ex: r.ex ?? "",
        cod: r.cod.trim(),
        name: r.name ?? "",
        ord: r.ord ?? null,
        supplier: r.supplier ?? "",
        main: r.main ?? null,
        day55: r.day55 ?? null,
        branches: r.branches ?? null,
        day120: r.day120 ?? null,
        batchDate,
        uploadedAt,
        order: null,
      }));

    if (cleaned.length === 0) {
      return NextResponse.json(
        { error: "No valid rows (cod required)" },
        { status: 400 }
      );
    }

    await connectDB();
    const result = await PriceEntry.insertMany(cleaned, { ordered: false });

    return NextResponse.json({ inserted: result.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);

    const filterType = searchParams.get("filterType");
    const value = searchParams.get("value")?.trim() ?? "";
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const limit = Math.min(
      parseInt(searchParams.get("limit") ?? "5000", 10),
      10000
    );

    const query: Record<string, unknown> = {};

    if (filterType === "date") {
      const range: Record<string, Date> = {};
      if (dateFrom) range.$gte = startOfDay(new Date(dateFrom));
      if (dateTo) {
        const to = startOfDay(new Date(dateTo));
        to.setUTCHours(23, 59, 59, 999);
        range.$lte = to;
      }
      if (Object.keys(range).length > 0) query.batchDate = range;
    } else if (filterType === "code" && value) {
      query.cod = { $regex: escapeRegex(value), $options: "i" };
    } else if (filterType === "name" && value) {
      query.name = { $regex: escapeRegex(value), $options: "i" };
    }

    const docs = await PriceEntry.find(query)
      .sort({ batchDate: -1, _id: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json({ entries: docs });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
