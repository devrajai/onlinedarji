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

  const name = String(body?.name ?? "").trim();
  const phoneRaw = String(body?.phone ?? "").replace(/[^0-9]/g, "");

  if (!name) {
    return NextResponse.json({ ok: false, error: "name required" }, { status: 400 });
  }
  if (phoneRaw.length < 10) {
    return NextResponse.json(
      { ok: false, error: "valid phone required" },
      { status: 400 }
    );
  }

  await appendJson("requests.json", {
    ...body,
    name,
    submitted_at: new Date().toISOString(),
    status: "pending",
  });

  return NextResponse.json({ ok: true });
}
