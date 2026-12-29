/** Fake day-assign reply: each pasted event goes to the local date prefix of ts. */

export function fakeDayAssignReply(prompt: string): string {
  const events: Array<{ id: string; days: string[] }> = [];
  for (const line of prompt.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) continue;
    try {
      const row = JSON.parse(trimmed) as { id?: unknown; ts?: unknown };
      if (typeof row.id !== "string" || typeof row.ts !== "string" || row.ts.length < 10) continue;
      events.push({ id: row.id, days: [row.ts.slice(0, 10)] });
    } catch {
      continue;
    }
  }
  return JSON.stringify({ events });
}
