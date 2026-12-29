import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("POST /ingest blank raw is 400 missing_raw; non-empty raw returns 202", async () => {
  const root = await mkdtemp(join(tmpdir(), "engram-ingest-http-"));
  const port = 18000 + Math.floor(Math.random() * 1000);
  const proc = Bun.spawn(["bun", "run", "server/index.ts"], {
    cwd: join(import.meta.dir, "../.."),
    env: {
      ...process.env,
      ENGRAM_STORE_DIR: root,
      ENGRAM_PORT: String(port),
      ENGRAM_AGENT: "nope",
    },
    stdout: "pipe",
    stderr: "pipe",
  });
  try {
    const started = Date.now();
    let ready = false;
    while (Date.now() - started < 8000) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/status`);
        if (res.ok) {
          ready = true;
          break;
        }
      } catch {
        await Bun.sleep(50);
      }
    }
    expect(ready).toBe(true);
    const blank = await fetch(`http://127.0.0.1:${port}/ingest`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ raw: "  " }),
    });
    expect(blank.status).toBe(400);
    expect(await blank.json()).toEqual({ error: "missing_raw" });

    const events = await fetch(`http://127.0.0.1:${port}/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ raw: "fictional mechanical event" }),
    });
    expect(events.status).toBe(200);

    const ingest = await fetch(`http://127.0.0.1:${port}/ingest`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ raw: "fictional ingest utterance" }),
    });
    expect(ingest.status).toBe(202);
    const body = (await ingest.json()) as { job_id: string; status: string };
    expect(body.job_id).toBeTruthy();
    expect(body.status).toBe("queued");
  } finally {
    proc.kill();
    await proc.exited;
    await rm(root, { recursive: true, force: true });
  }
});
