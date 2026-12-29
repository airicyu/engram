import { expect, test } from "bun:test";
import { parseChainMarkdown, parseJsonReply, parseNodeMarkdown } from "./reply.ts";

test("json reply accepts raw object or one json fence", () => {
  expect(parseJsonReply('{"a":1}')).toEqual({ a: 1 });
  expect(parseJsonReply("```json\n{\"a\":2}\n```")).toEqual({ a: 2 });
  expect(() => parseJsonReply("not json")).toThrow(/not JSON/);
});

test("chain markdown must start with ## after optional frontmatter", () => {
  expect(parseChainMarkdown("## Topic\n\nBody.\n")).toContain("## Topic");
  expect(parseChainMarkdown("---\nopen: true\n---\n\n## Topic\n")).toContain("## Topic");
  expect(() => parseChainMarkdown("# Day\n")).toThrow(/##/);
});

test("chain markdown drops a preamble before the first ##", () => {
  expect(parseChainMarkdown("Here is the fictional day.\n\n## Topic\n\nA fictional sentence.\n")).toBe(
    "## Topic\n\nA fictional sentence.\n",
  );
  expect(parseChainMarkdown("Preamble sentence.## Topic\n\nA fictional sentence.\n")).toBe(
    "## Topic\n\nA fictional sentence.\n",
  );
  expect(parseChainMarkdown("Preamble.\n### Topic\n\nA fictional sentence.\n")).toBe(
    "### Topic\n\nA fictional sentence.\n",
  );
});

test("chain markdown shape log does not include reply prose", () => {
  try {
    parseChainMarkdown("Here is the fictional day.\n\nA fictional sentence.\n");
    throw new Error("expected parse to fail");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    expect(message).toContain("chain markdown must start with ##");
    expect(message).toContain("first=other");
    expect(message).toContain("later_h2=false");
    expect(message).toContain("whole_fence=false");
    expect(message).not.toContain("fictional");
    expect(message).not.toContain("Here is");
  }
});

test("node markdown must contain a # heading", () => {
  expect(parseNodeMarkdown("# Name\n\n## Identity\n")).toContain("# Name");
  expect(() => parseNodeMarkdown("## Identity\n")).toThrow(/# heading/);
});
