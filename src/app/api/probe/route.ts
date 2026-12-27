import { shelf } from "@/server/shelf";
export const dynamic = "force-dynamic";
// Only on a test address: does the real store behave as the game expects?
export async function GET() {
  const name = `probe/${crypto.randomUUID()}`;
  const s = shelf();
  const b = (n: number) => new Uint8Array(30000).fill(n);
  const out: unknown[] = [];
  const t0 = Date.now();
  const step = async (n: string, f: () => Promise<unknown>) => { const t = Date.now(); try { out.push([n, await f(), Date.now() - t]); } catch (e) { out.push([n, String(e)]); } };
  let a = "", c = "";
  await step("missing", async () => (await s.read(name)) === null);
  await step("create", async () => (a = (await s.write(name, b(1), null)) ?? "") !== "");
  await step("create twice", async () => s.write(name, b(9), null));
  await step("same", async () => { const r = await s.read(name, a); return [r?.tag === a, r?.body === null]; });
  await step("full", async () => { const r = await s.read(name); return [r?.tag === a, r?.tag, a, r?.body?.length, r?.body?.[0]]; });
  await step("write with read tag", async () => { const r = await s.read(name); a = (await s.write(name, b(4), r!.tag)) ?? a; return r!.tag !== a; });
  await step("next", async () => (c = (await s.write(name, b(2), a)) ?? "") !== "" && c !== a);
  await step("stale", async () => (await s.write(name, b(3), a)) === null);
  await step("fresh read", async () => { const r = await s.read(name, a); return [r?.tag === c, r?.body?.[0], a.slice(0, 3)]; });
  return Response.json({ out, all: Date.now() - t0 });
}
