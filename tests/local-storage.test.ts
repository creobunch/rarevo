import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { isSafeKey, LocalStorageProvider } from "../src/lib/storage/local-storage.provider";
import { GET } from "../src/app/media/[key]/route";

describe("Local storage provider", () => {
  let dir: string;
  const storage = new LocalStorageProvider();
  const serve = (key: string) => GET(new Request(`http://x/media/${key}`), { params: Promise.resolve({ key }) });

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "storage-test-"));
    process.env.STORAGE_DIR = dir;
  });

  afterAll(async () => {
    delete process.env.STORAGE_DIR;
    await rm(dir, { recursive: true, force: true });
  });

  it("rejects keys that could leave the storage folder", () => {
    for (const key of ["../secret.png", "a/b.png", "..png", ".env", "", "a\\b.png"]) {
      expect(isSafeKey(key)).toBe(false);
    }
    expect(isSafeKey("oud-123-abc.webp")).toBe(true);
  });

  it("stores, lists, serves and deletes a file", async () => {
    const url = await storage.put("photo-1.png", Buffer.from("png-bytes"));
    expect(url).toBe("/media/photo-1.png");
    await expect(storage.put("photo-1.png", Buffer.from("again"))).rejects.toThrow();

    expect((await storage.list(10)).map((a) => a.key)).toEqual(["photo-1.png"]);

    const res = await serve("photo-1.png");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(await res.text()).toBe("png-bytes");

    expect(await storage.delete("photo-1.png")).toBe(true);
    expect((await serve("photo-1.png")).status).toBe(404);
  });

  it("never serves non-image files or unsafe keys", async () => {
    await storage.put("page.html", Buffer.from("<script>"));
    expect((await serve("page.html")).status).toBe(404);
    expect((await serve("..%2Fpage.html")).status).toBe(404);
  });

  it("refuses to guess a folder in production", async () => {
    const saved = { dir: process.env.STORAGE_DIR, env: process.env.NODE_ENV };
    delete process.env.STORAGE_DIR;
    (process.env as Record<string, string>).NODE_ENV = "production";
    try {
      await expect(new LocalStorageProvider().put("a.png", Buffer.from(""))).rejects.toThrow(/STORAGE_DIR/);
    } finally {
      process.env.STORAGE_DIR = saved.dir;
      (process.env as Record<string, string | undefined>).NODE_ENV = saved.env;
    }
  });
});
