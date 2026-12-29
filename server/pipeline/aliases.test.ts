import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handlerRunner, type AgentRunner } from "../agent/runner.ts";
import { parseAliases, writeNodeFile } from "./files.ts";
import { runNodeMerge } from "./node.ts";

async function tempMemories(): Promise<{ root: string; memories: string }> {
  const root = await mkdtemp(join(tmpdir(), "engram-alias-"));
  const memories = join(root, "memories");
  await mkdir(join(memories, "nodes"), { recursive: true });
  await mkdir(join(memories, "chain"), { recursive: true });
  return { root, memories };
}

test("writeNodeFile keeps aliases and activity_score when the reply has no frontmatter", async () => {
  const { root, memories } = await tempMemories();
  try {
    await mkdir(join(memories, "nodes", "fict-a"), { recursive: true });
    await writeFile(
      join(memories, "nodes", "fict-a", "fict-a.md"),
      "---\nactivity_score: 41\naliases:\n  - fict-alias\n---\n# Fictional\n",
      "utf8",
    );
    await writeNodeFile(memories, "fict-a", "# Fictional\n\n## Identity\n\nUpdated.\n");
    const written = await readFile(join(memories, "nodes", "fict-a", "fict-a.md"), "utf8");
    expect(written).toContain("activity_score: 41");
    expect(parseAliases(written)).toContain("fict-alias");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("writeNodeFile keeps an alias that contains a double quote", async () => {
  const { root, memories } = await tempMemories();
  try {
    await mkdir(join(memories, "nodes", "fict-a"), { recursive: true });
    await writeFile(
      join(memories, "nodes", "fict-a", "fict-a.md"),
      '---\naliases:\n  - fict"quote\n---\n# Fictional\n',
      "utf8",
    );
    await writeNodeFile(memories, "fict-a", "# Fictional\n\n## Identity\n\nUpdated.\n");
    const written = await readFile(join(memories, "nodes", "fict-a", "fict-a.md"), "utf8");
    expect(parseAliases(written)).toContain('fict"quote');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("writeNodeFile keeps an old alias and a new reply alias", async () => {
  const { root, memories } = await tempMemories();
  try {
    await mkdir(join(memories, "nodes", "fict-a"), { recursive: true });
    await writeFile(
      join(memories, "nodes", "fict-a", "fict-a.md"),
      "---\naliases:\n  - fict-alias\n---\n# Fictional\n",
      "utf8",
    );
    await writeNodeFile(
      memories,
      "fict-a",
      "---\naliases:\n  - fict-new\n---\n# Fictional\n\n## Identity\n\nUpdated.\n",
    );
    const written = await readFile(join(memories, "nodes", "fict-a", "fict-a.md"), "utf8");
    expect(parseAliases(written)).toEqual(expect.arrayContaining(["fict-alias", "fict-new"]));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("merge writes previous aliases, reply alias, from-id, and from H1", async () => {
  const { root, memories } = await tempMemories();
  const runner: AgentRunner = handlerRunner(
    () => "---\naliases:\n  - fict-reply\n---\n# Merged\n\n## Identity\n\nFictional merge.\n",
  );
  try {
    await mkdir(join(memories, "nodes", "side"), { recursive: true });
    await mkdir(join(memories, "nodes", "main"), { recursive: true });
    await writeFile(
      join(memories, "nodes", "side", "side.md"),
      "---\naliases:\n  - fict-from\n---\n# Side Name\n",
      "utf8",
    );
    await writeFile(
      join(memories, "nodes", "main", "main.md"),
      "---\naliases:\n  - fict-into\n---\n# Main\n",
      "utf8",
    );
    await runNodeMerge({
      memoriesRoot: memories,
      runner,
      onLog: () => {},
      fromId: "side",
      intoId: "main",
    });
    const written = await readFile(join(memories, "nodes", "main", "main.md"), "utf8");
    expect(parseAliases(written)).toEqual(
      expect.arrayContaining(["fict-from", "fict-into", "fict-reply", "side", "Side Name"]),
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("merge with no reply frontmatter still keeps previous aliases, from-id, and from H1", async () => {
  const { root, memories } = await tempMemories();
  const runner: AgentRunner = handlerRunner(() => "# Merged\n\n## Identity\n\nFictional merge.\n");
  try {
    await mkdir(join(memories, "nodes", "side"), { recursive: true });
    await mkdir(join(memories, "nodes", "main"), { recursive: true });
    await writeFile(
      join(memories, "nodes", "side", "side.md"),
      "---\naliases:\n  - fict-from\n---\n# Side Name\n",
      "utf8",
    );
    await writeFile(
      join(memories, "nodes", "main", "main.md"),
      "---\naliases:\n  - fict-into\n---\n# Main\n",
      "utf8",
    );
    await runNodeMerge({
      memoriesRoot: memories,
      runner,
      onLog: () => {},
      fromId: "side",
      intoId: "main",
    });
    const written = await readFile(join(memories, "nodes", "main", "main.md"), "utf8");
    expect(parseAliases(written)).toEqual(expect.arrayContaining(["fict-from", "fict-into", "side", "Side Name"]));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
