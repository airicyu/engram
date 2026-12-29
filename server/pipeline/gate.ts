/**
 * Required chain files for one distill run, from the days written this run.
 * Ended means Sunday before today, month before today's month, or year before today's year.
 */

import { dayToWeekId, isValidDayId, weekDateRange } from "../chain/time.ts";
import type { EndedOpenChain } from "../chain/open-chain.ts";

export type PoolEvent = {
  id?: string;
  ts?: string;
  raw?: string;
  note?: string;
};

export function weekEnded(weekId: string, today: string): boolean {
  return weekDateRange(weekId).end < today;
}

export function monthEnded(monthId: string, today: string): boolean {
  return monthId < today.slice(0, 7);
}

export function yearEnded(yearId: string, today: string): boolean {
  return yearId < today.slice(0, 4);
}

export function monthsOverlappingWeek(weekId: string): string[] {
  const { start, end } = weekDateRange(weekId);
  const months = new Set<string>([start.slice(0, 7), end.slice(0, 7)]);
  return [...months].sort();
}

export type RequiredChain = {
  days: string[];
  weeks: string[];
  months: string[];
  years: string[];
  currentWeek: string | null;
};

export function requiredChain(
  today: string,
  daysWritten: string[],
  endedOpen: EndedOpenChain,
): RequiredChain {
  const days = [...new Set(daysWritten.filter(isValidDayId))].sort();
  const currentWeekId = dayToWeekId(today);
  const weeks = new Set<string>(endedOpen.week);
  let currentWeek: string | null = null;
  for (const day of days) {
    const weekId = dayToWeekId(day);
    if (weekId === currentWeekId) {
      currentWeek = currentWeekId;
      weeks.add(weekId);
    } else if (weekEnded(weekId, today)) {
      weeks.add(weekId);
    }
  }

  const endedWeeksWritten = [...weeks].filter((id) => weekEnded(id, today));
  const months = new Set<string>(endedOpen.month);
  for (const day of days) {
    const monthId = day.slice(0, 7);
    if (monthEnded(monthId, today)) months.add(monthId);
  }
  for (const weekId of endedWeeksWritten) {
    for (const monthId of monthsOverlappingWeek(weekId)) {
      if (monthEnded(monthId, today)) months.add(monthId);
    }
  }

  const endedMonthsWritten = [...months].filter((id) => monthEnded(id, today));
  const years = new Set<string>(endedOpen.year);
  for (const day of days) {
    const yearId = day.slice(0, 4);
    if (yearEnded(yearId, today)) years.add(yearId);
  }
  for (const monthId of endedMonthsWritten) {
    const yearId = monthId.slice(0, 4);
    if (yearEnded(yearId, today)) years.add(yearId);
  }

  return {
    days,
    weeks: [...weeks].sort(),
    months: [...months].sort(),
    years: [...years].sort(),
    currentWeek,
  };
}
