import "server-only";
import { promises as fs } from "fs";
import path from "path";

/**
 * Tiny JSON key-value store.
 * - Upstash Redis (REST) when UPSTASH_REDIS_REST_URL / TOKEN are set: persistent on any host.
 * - Otherwise a local JSON file in .data/ (or the OS temp dir on read-only hosts).
 */
interface KV {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
}

class UpstashKV implements KV {
  constructor(private url: string, private token: string) {}
  private async cmd(args: unknown[]) {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" },
      body: JSON.stringify(args),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Storage error ${res.status}`);
    return (await res.json()).result;
  }
  async get<T>(key: string) {
    const r = await this.cmd(["GET", `persona:${key}`]);
    return r ? (JSON.parse(r) as T) : null;
  }
  async set(key: string, value: unknown) {
    await this.cmd(["SET", `persona:${key}`, JSON.stringify(value)]);
  }
}

class FileKV implements KV {
  private data: Record<string, unknown> | null = null;
  private writing: Promise<void> = Promise.resolve();
  private file: string;
  constructor() {
    const dir = process.env.VERCEL ? path.join("/tmp", "persona") : path.join(process.cwd(), ".data");
    this.file = path.join(dir, "db.json");
  }
  private async load() {
    if (this.data) return this.data;
    try {
      this.data = JSON.parse(await fs.readFile(this.file, "utf8"));
    } catch {
      this.data = {};
    }
    return this.data!;
  }
  async get<T>(key: string) {
    const d = await this.load();
    return (d[key] as T) ?? null;
  }
  async set(key: string, value: unknown) {
    const d = await this.load();
    d[key] = value;
    this.writing = this.writing.then(async () => {
      await fs.mkdir(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(d));
      await fs.rename(tmp, this.file);
    });
    await this.writing;
  }
}

const g = globalThis as unknown as { __kv?: KV };
export const kv: KV = (g.__kv ??=
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new UpstashKV(process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN)
    : new FileKV());

export const storageKind = () => (process.env.UPSTASH_REDIS_REST_URL ? "upstash" : process.env.VERCEL ? "temporary" : "local-file");
