import type { CallSheet, CastMember, Scene } from '../types/callSheet';
import { generateId } from './id';

export const STORAGE_KEY = 'shooter.callSheets.v1';

let lastSerializedSnapshot: string | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function sanitizeScene(raw: unknown): Scene | null {
  if (!isRecord(raw)) return null;
  return {
    id: asString(raw.id) || generateId(),
    sceneNumber: asString(raw.sceneNumber),
    description: asString(raw.description),
    scheduledTime: asString(raw.scheduledTime),
  };
}

function sanitizeCastMember(raw: unknown): CastMember | null {
  if (!isRecord(raw)) return null;
  return {
    id: asString(raw.id) || generateId(),
    name: asString(raw.name),
    character: asString(raw.character),
    callTime: asString(raw.callTime),
  };
}

export function sanitizeCallSheet(raw: unknown): CallSheet | null {
  if (!isRecord(raw)) return null;
  const now = new Date().toISOString();
  const scenesRaw = Array.isArray(raw.scenes) ? raw.scenes : [];
  const castRaw = Array.isArray(raw.cast) ? raw.cast : [];

  return {
    id: asString(raw.id) || generateId(),
    productionName: asString(raw.productionName),
    shootDay: asString(raw.shootDay),
    shootDate: asString(raw.shootDate),
    generalCallTime: asString(raw.generalCallTime),
    location: asString(raw.location),
    address: asString(raw.address),
    notes: asString(raw.notes),
    scenes: scenesRaw.map(sanitizeScene).filter((item): item is Scene => item !== null),
    cast: castRaw.map(sanitizeCastMember).filter((item): item is CastMember => item !== null),
    createdAt: asString(raw.createdAt, now),
    updatedAt: asString(raw.updatedAt, now),
  };
}

export function loadCallSheets(): CallSheet[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      lastSerializedSnapshot = null;
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    lastSerializedSnapshot = raw;
    return parsed
      .map(sanitizeCallSheet)
      .filter((sheet): sheet is CallSheet => sheet !== null);
  } catch {
    return [];
  }
}

export function saveCallSheets(sheets: CallSheet[]): { ok: boolean; error?: string } {
  try {
    const serialized = JSON.stringify(sheets);
    if (serialized === lastSerializedSnapshot) {
      return { ok: true };
    }
    window.localStorage.setItem(STORAGE_KEY, serialized);
    lastSerializedSnapshot = serialized;
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save to localStorage';
    return { ok: false, error: message };
  }
}

export function getCallSheetById(id: string): CallSheet | undefined {
  return loadCallSheets().find((sheet) => sheet.id === id);
}

export function upsertCallSheet(sheet: CallSheet): { ok: boolean; error?: string } {
  const existing = loadCallSheets();
  const index = existing.findIndex((item) => item.id === sheet.id);
  const next =
    index >= 0
      ? existing.map((item, idx) => (idx === index ? sheet : item))
      : [sheet, ...existing];
  return saveCallSheets(next);
}

export function deleteCallSheetById(id: string): { ok: boolean; error?: string } {
  const existing = loadCallSheets();
  const next = existing.filter((sheet) => sheet.id !== id);
  return saveCallSheets(next);
}

export function createNewCallSheet(overrides?: Partial<CallSheet>): CallSheet {
  const now = new Date().toISOString();
  const formattedDate = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return {
    id: generateId(),
    productionName: '',
    shootDay: 'Day 01',
    shootDate: formattedDate,
    generalCallTime: '07:00',
    location: '',
    address: '',
    notes: '',
    scenes: [],
    cast: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function resetStorageCacheForTests(): void {
  lastSerializedSnapshot = null;
}
