import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface Kept {
  tag: string;
  /** Null when it is the same as the one that was asked about. */
  body: Uint8Array<ArrayBuffer> | null;
}

/** Where linked islands are kept. A write with a tag only goes through while that tag is still the latest. */
export interface Shelf {
  read(name: string, known?: string): Promise<Kept | null>;
  /** The new tag, or null when somebody else was faster. */
  write(name: string, body: Uint8Array<ArrayBuffer>, tag: string | null): Promise<string | null>;
}

/** Reading may give the mark in its weak form, which a write would not accept. */
const strong = (tag: string) => tag.replace(/^W\//, "");

const TYPE = "application/octet-stream";

const online: Shelf = {
  async read(name, known) {
    // The cache could hand out an island from before the last change.
    const r = await get(name, { access: "private", useCache: false, ...(known ? { ifNoneMatch: known } : {}) });
    if (!r) return null;
    if (r.statusCode === 304) return { tag: known!, body: null };
    return { tag: strong(r.blob.etag), body: new Uint8Array(await new Response(r.stream).arrayBuffer()) };
  },
  async write(name, body, tag) {
    try {
      return strong((await put(name, Buffer.from(body), { access: "private", contentType: TYPE, cacheControlMaxAge: 60, ...(tag ? { allowOverwrite: true, ifMatch: tag } : {}) })).etag);
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) return null;
      throw e;
    }
  },
};

/** The same in a folder, for work on a computer without the online storage. */
const folder = (root: string): Shelf => {
  const tagOf = (b: Uint8Array) => `"${createHash("sha1").update(b).digest("hex")}"`;
  const at = (name: string) => join(root, name.replaceAll("/", "_"));
  const load = (name: string) => readFile(at(name)).then((b) => new Uint8Array(b), () => null);
  return {
    async read(name, known) {
      const body = await load(name);
      if (!body) return null;
      const tag = tagOf(body);
      return { tag, body: tag === known ? null : body };
    },
    async write(name, body, tag) {
      const old = await load(name);
      if (tag ? !old || tagOf(old) !== tag : old) return null;
      await mkdir(root, { recursive: true });
      await writeFile(at(name), body);
      return tagOf(body);
    },
  };
};

export const shelf = (): Shelf => (process.env.SYNC_DIR ? folder(process.env.SYNC_DIR) : online);
