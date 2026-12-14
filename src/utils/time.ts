import type { CastMember, Scene } from '../types/callSheet';

/**
 * Parses a time string into minutes since midnight (0..1439).
 * Supports 24-hour ("06:30", "6:30", "0630") and 12-hour ("6:30 AM", "2:15 PM", "7am") formats.
 * Returns null for missing or invalid time strings.
 */
export function parseTimeMinutes(raw: string | undefined | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 12-hour format with AM/PM, e.g. "6:30 AM", "12:00pm", "7 am"
  const twelveHourMatch = trimmed.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (twelveHourMatch) {
    const hourRaw = Number(twelveHourMatch[1]);
    const minute = twelveHourMatch[2] ? Number(twelveHourMatch[2]) : 0;
    const period = twelveHourMatch[3].toUpperCase();

    if (hourRaw < 1 || hourRaw > 12 || minute < 0 || minute > 59) {
      return null;
    }

    let hour24 = hourRaw % 12;
    if (period === 'PM') {
      hour24 += 12;
    }
    return hour24 * 60 + minute;
  }

  // 24-hour format with colon, e.g. "06:30", "6:30", "14:00"
  const twentyFourColonMatch = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (twentyFourColonMatch) {
    const hour = Number(twentyFourColonMatch[1]);
    const minute = Number(twentyFourColonMatch[2]);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      return null;
    }
    return hour * 60 + minute;
  }

  // Compact 4-digit 24-hour format, e.g. "0630", "1400"
  const compactMatch = trimmed.match(/^(\d{2})(\d{2})$/);
  if (compactMatch) {
    const hour = Number(compactMatch[1]);
    const minute = Number(compactMatch[2]);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      return null;
    }
    return hour * 60 + minute;
  }

  return null;
}

function sortByTimeField<T>(items: readonly T[], getTime: (item: T) => string): T[] {
  return items
    .map((item, index) => ({
      item,
      index,
      minutes: parseTimeMinutes(getTime(item)),
    }))
    .sort((a, b) => {
      if (a.minutes !== null && b.minutes !== null) {
        if (a.minutes !== b.minutes) {
          return a.minutes - b.minutes;
        }
        return a.index - b.index;
      }
      if (a.minutes !== null) return -1;
      if (b.minutes !== null) return 1;
      return a.index - b.index;
    })
    .map((entry) => entry.item);
}

export function sortScenesChronologically(scenes: readonly Scene[]): Scene[] {
  return sortByTimeField(scenes, (scene) => scene.scheduledTime);
}

export function sortCastByCallTime(cast: readonly CastMember[]): CastMember[] {
  return sortByTimeField(cast, (member) => member.callTime);
}
