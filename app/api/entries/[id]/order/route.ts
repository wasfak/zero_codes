import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { PriceEntry } from "@/models/PriceEntry";
import { ORDER_SOURCES, OrderSource } from "@/lib/columns";

export const dynamic = "force-dynamic";

interface OrderPayload {
  from: OrderSource | null; // null = clear order
}

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const body = (await req.json()) as OrderPayload;

    await connectDB();

    if (body.from === null) {
      const updated = await PriceEntry.findByIdAndUpdate(
        id,
        { $set: { order: null } },
        { new: true }
      ).lean();
      if (!updated) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json({ entry: updated });
    }

    if (!ORDER_SOURCES.includes(body.from)) {
      return NextResponse.json(
        { error: "Invalid order source" },
        { status: 400 }
      );
    }

    const updated = await PriceEntry.findByIdAndUpdate(
      id,
      {
        $set: {
          order: { from: body.from, orderedAt: new Date() },
        },
      },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ entry: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
