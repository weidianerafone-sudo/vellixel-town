import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { shelf } from "@/server/shelf";
import { newCode, readCode } from "@/state/code";

// Islands that are linked between devices. The code is the only key: whoever has it can read and change the island.
//   POST  a new island         -> { code, tag }
//   GET   x-code, x-tag        -> the island with its tag, or 204 when nothing changed
//   PUT   x-code, x-tag        -> { tag }, or 409 when another device was faster
// Bodies are gzip of { name, hand, island }.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LIMIT = 2_500_000;
const quiet = { "cache-control": "no-store" };
const answer = (status: number, body: object = {}) => Response.json(body, { status, headers: quiet });
/** The store only knows a fingerprint of the code. */
const place = (code: string) => `islands/${createHash("sha256").update(`vellixel ${code}`).digest("hex")}`;

/** Requests of one address on this machine in the last minutes. It slows down whoever tries codes or fills the store. */
const seen = new Map<string, { from: number; n: number }>();
function tooMany(request: Request, cost: number): boolean {
  const who = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const now = Date.now();
  if (seen.size > 5000) seen.clear();
  let s = seen.get(who);
  if (!s || now - s.from > 300_000) seen.set(who, (s = { from: now, n: 0 }));
  s.n += cost;
  return s.n > 240;
}

async function bodyOf(request: Request): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(request.headers.get("content-length") ?? 0) > LIMIT) return null;
  const body = new Uint8Array(await request.arrayBuffer());
  if (!body.length || body.length > LIMIT) return null;
  try {
    const { name, hand, island } = JSON.parse(gunzipSync(body, { maxOutputLength: 20_000_000 }).toString()) as Record<string, unknown>;
    const s = island as Record<string, unknown> | null;
    if (typeof name !== "string" || name.length > 40 || !Number.isInteger(hand) || s?.app !== "vellixel" || !Array.isArray(s.ground) || !Array.isArray(s.objects)) return null;
    return body;
  } catch {
    return null;
  }
}

async function safely(work: () => Promise<Response>): Promise<Response> {
  try {
    return await work();
  } catch (e) {
    console.error("sync", e instanceof Error ? `${e.name}: ${e.message}` : "failed");
    return answer(503);
  }
}

export const POST = (request: Request) =>
  safely(async () => {
    if (request.headers.get("x-code") !== "new") return answer(400);
    if (tooMany(request, 20)) return answer(429);
    const body = await bodyOf(request);
    if (!body) return answer(400);
    const code = newCode();
    const tag = await shelf().write(place(code), body, null);
    return tag ? answer(201, { code, tag }) : answer(503);
  });

export const GET = (request: Request) =>
  safely(async () => {
    const code = readCode(request.headers.get("x-code") ?? "");
    if (!code) return answer(400);
    if (tooMany(request, 1)) return answer(429);
    const kept = await shelf().read(place(code), request.headers.get("x-tag") ?? undefined);
    if (!kept) return tooMany(request, 10) ? answer(429) : answer(404);
    if (!kept.body) return new Response(null, { status: 204, headers: quiet });
    return new Response(kept.body, { headers: { ...quiet, "content-type": "application/octet-stream", "x-tag": kept.tag } });
  });

export const PUT = (request: Request) =>
  safely(async () => {
    const code = readCode(request.headers.get("x-code") ?? "");
    const tag = request.headers.get("x-tag");
    if (!code || !tag) return answer(400);
    if (tooMany(request, 2)) return answer(429);
    const body = await bodyOf(request);
    if (!body) return answer(400);
    const next = await shelf().write(place(code), body, tag);
    return next ? answer(200, { tag: next }) : answer(409);
  });
