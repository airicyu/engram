/**
 * Parse an untrusted model reply as JSON or as markdown.
 * Shape checks are file shape, not a prose grade.
 */

export function unwrapFence(text: string): string {
  const trimmed = text.trim();
  const fence = trimmed.match(/^```(?:json|markdown|md)?\n([\s\S]*?)\n```$/);
  return fence ? fence[1]!.trim() : trimmed;
}

export function parseJsonReply(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fence = trimmed.match(/```json\n([\s\S]*?)\n```/);
    if (!fence) throw new Error("model reply is not JSON");
    return JSON.parse(fence[1]!);
  }
}

export function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} is not an object`);
  }
  return value as Record<string, unknown>;
}

export function requireString(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${label} missing`);
  return value;
}

function bodyAfterFrontmatter(md: string): string {
  const m = md.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?([\s\S]*)$/);
  return (m ? m[1]! : md).trim();
}

function firstNonEmptyLine(text: string): string {
  return text.split("\n").find((line) => line.trim()) ?? "";
}

function firstLineKind(line: string): string {
  const trim = line.trim();
  if (!trim) return "empty";
  if (trim.startsWith("##")) return "h2";
  if (trim.startsWith("#")) return "h1";
  if (trim.startsWith("```")) return "fence";
  if (trim.startsWith("---")) return "rule";
  return "other";
}

/** Shape only. Does not include reply prose. */
export function chainReplyShape(text: string): string {
  const trimmed = text.trim();
  const wholeFence = /^```(?:json|markdown|md)?\n[\s\S]*\n```$/.test(trimmed);
  const unwrapped = unwrapFence(text);
  const body = bodyAfterFrontmatter(unwrapped);
  const first = firstNonEmptyLine(body);
  const laterH2 = body.split("\n").some((line) => line.trim().startsWith("##"));
  return [
    `chars=${trimmed.length}`,
    `lines=${trimmed ? trimmed.split("\n").length : 0}`,
    `whole_fence=${wholeFence}`,
    `any_fence=${trimmed.includes("```")}`,
    `frontmatter=${/^---\r?\n/.test(unwrapped)}`,
    `first=${firstLineKind(first)}`,
    `first_len=${first.trim().length}`,
    `later_h2=${laterH2}`,
  ].join(" ");
}

function recoverChainMarkdown(md: string): string {
  const fence = md.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  const prefix = fence ? fence[0] : "";
  const body = fence ? md.slice(prefix.length) : md;
  if (firstNonEmptyLine(body).trim().startsWith("##")) return md;
  let idx = body.indexOf("##");
  if (idx < 0) return md;
  while (idx > 0 && body[idx - 1] === "#") idx -= 1;
  return `${prefix}${body.slice(idx)}`;
}

export function parseChainMarkdown(text: string): string {
  const unwrapped = unwrapFence(text);
  if (!unwrapped) throw new Error(`empty chain markdown ${chainReplyShape(text)}`);
  const md = recoverChainMarkdown(unwrapped);
  const body = bodyAfterFrontmatter(md);
  const first = firstNonEmptyLine(body);
  if (!first.startsWith("##")) {
    throw new Error(`chain markdown must start with ## ${chainReplyShape(text)}`);
  }
  return md.endsWith("\n") ? md : `${md}\n`;
}

export function parseNodeMarkdown(text: string): string {
  const md = unwrapFence(text);
  if (!md) throw new Error("empty node markdown");
  const body = bodyAfterFrontmatter(md);
  if (!/^#\s+\S/m.test(body)) throw new Error("node markdown must have a # heading");
  return md.endsWith("\n") ? md : `${md}\n`;
}

export function stripOpenFlag(text: string): string {
  const fence = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!fence) return text;
  const kept = (fence[1] ?? "")
    .split("\n")
    .filter((line) => !/^open:\s*true\s*$/.test(line) && line.trim() !== "");
  const rest = text.slice(fence[0].length).replace(/^\n/, "");
  if (kept.length === 0) return rest;
  return `---\n${kept.join("\n")}\n---\n${rest}`;
}

export function withOpenFlag(text: string): string {
  const stripped = stripOpenFlag(text);
  return `---\nopen: true\n---\n\n${stripped.replace(/^\n/, "")}`;
}

export function fileIsOpen(text: string): boolean {
  const fence = text.match(/^---\n([\s\S]*?)\n---/);
  if (!fence) return false;
  return /^open:\s*true\s*$/m.test(fence[1] ?? "");
}
