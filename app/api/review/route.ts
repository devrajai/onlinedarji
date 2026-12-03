import { NextResponse } from "next/server";
import { appendJson } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Record<string, unknown> | null = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  const shop_id = String(body?.shop_id ?? "").trim();
  const name = String(body?.name ?? "").trim();
  const comment = String(body?.comment ?? "").trim();
  const rating = Number(body?.rating ?? 0);

  if (!shop_id || !name || !comment) {
    return NextResponse.json({ ok: false, error: "missing fields" }, { status: 400 });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ ok: false, error: "rating 1-5" }, { status: 400 });
  }

  await appendJson("reviews.json", {
    shop_id,
    name,
    rating,
    comment,
    date: new Date().toISOString().slice(0, 10),
  });

  return NextResponse.json({ ok: true });
}
