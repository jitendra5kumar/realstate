import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { parseLead } from "@/lib/leads";

export const runtime = "nodejs";

/** Best-effort limit per server instance. Put a shared limiter in front for real traffic. */
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 600000);
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(ip, recent);
  return recent.length > 8;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  // Hidden field that people never see. Bots fill it in.
  if ((body as { company?: string } | null)?.company) return NextResponse.json({ ok: true });
  const { lead, errors } = parseLead(body);
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 422 });
  if (limited(req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local")) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const record = { ...lead, receivedAt: new Date().toISOString() };
  const webhook = process.env.LEAD_WEBHOOK_URL;
  try {
    if (webhook) {
      const res = await fetch(webhook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(record), signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`Webhook answered ${res.status}`);
    } else if (process.env.NODE_ENV !== "production") {
      const dir = path.join(process.cwd(), ".data");
      await mkdir(dir, { recursive: true });
      await appendFile(path.join(dir, "leads.jsonl"), `${JSON.stringify(record)}\n`);
    } else {
      // Never tell a visitor their enquiry arrived when nobody will receive it.
      throw new Error("LEAD_WEBHOOK_URL is not set");
    }
  } catch (e) {
    console.error("Lead delivery failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Delivery failed" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
