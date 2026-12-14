import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CallSheet, CastMember, Scene } from '../../types/callSheet';
import {
  buildShareUrl,
  decodeCallSheetSnapshot,
  encodeCallSheetSnapshot,
  MAX_RECOMMENDED_SHARE_URL_LENGTH,
} from '../share';
import {
  createNewCallSheet,
  deleteCallSheetById,
  loadCallSheets,
  resetStorageCacheForTests,
  saveCallSheets,
  STORAGE_KEY,
  upsertCallSheet,
} from '../storage';
import {
  parseTimeMinutes,
  sortCastByCallTime,
  sortScenesChronologically,
} from '../time';

describe('parseTimeMinutes & chronological sorting', () => {
  it('parses 24-hour and 12-hour time strings accurately', () => {
    expect(parseTimeMinutes('06:30')).toBe(390);
    expect(parseTimeMinutes('6:30')).toBe(390);
    expect(parseTimeMinutes('14:00')).toBe(840);
    expect(parseTimeMinutes('0930')).toBe(570);
    expect(parseTimeMinutes('6:30 AM')).toBe(390);
    expect(parseTimeMinutes('2:15 PM')).toBe(855);
    expect(parseTimeMinutes('12:00 PM')).toBe(720);
    expect(parseTimeMinutes('12:30 AM')).toBe(30);
  });

  it('returns null for missing or invalid times', () => {
    expect(parseTimeMinutes('')).toBeNull();
    expect(parseTimeMinutes('   ')).toBeNull();
    expect(parseTimeMinutes('TBD')).toBeNull();
    expect(parseTimeMinutes('25:00')).toBeNull();
    expect(parseTimeMinutes('13:00 PM')).toBeNull();
    expect(parseTimeMinutes('09:65')).toBeNull();
  });

  it('sorts scenes chronologically rather than alphabetically and puts invalid times last', () => {
    const scenes: Scene[] = [
      { id: '1', sceneNumber: 'SC 10', description: 'Late', scheduledTime: '14:00' },
      { id: '2', sceneNumber: 'SC 2', description: 'Missing', scheduledTime: '' },
      { id: '3', sceneNumber: 'SC 3', description: 'Nine AM', scheduledTime: '9:00' },
      { id: '4', sceneNumber: 'SC 4', description: 'Ten AM', scheduledTime: '10:00' },
      { id: '5', sceneNumber: 'SC 5', description: 'One PM', scheduledTime: '1:00 PM' },
      { id: '6', sceneNumber: 'SC 6', description: 'Invalid', scheduledTime: 'TBD' },
    ];

    const sorted = sortScenesChronologically(scenes);
    expect(sorted.map((s) => s.id)).toEqual(['3', '4', '5', '1', '2', '6']);
  });

  it('sorts cast members by individual call time', () => {
    const cast: CastMember[] = [
      { id: 'c1', name: 'Tomasz', character: 'Julian', callTime: '10:15' },
      { id: 'c2', name: 'Nadia', character: 'Maya', callTime: '6:45 AM' },
      { id: 'c3', name: 'Extra', character: 'Passerby', callTime: '' },
      { id: 'c4', name: 'Director', character: 'Self', callTime: '08:00' },
    ];

    const sorted = sortCastByCallTime(cast);
    expect(sorted.map((c) => c.id)).toEqual(['c2', 'c4', 'c1', 'c3']);
  });
});

describe('localStorage persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStorageCacheForTests();
  });

  it('returns empty array when storage is empty or corrupted', () => {
    expect(loadCallSheets()).toEqual([]);

    window.localStorage.setItem(STORAGE_KEY, '{not-valid-json');
    expect(loadCallSheets()).toEqual([]);

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ not: 'an-array' }));
    expect(loadCallSheets()).toEqual([]);
  });

  it('saves, updates, and deletes multiple call sheets', () => {
    const first = createNewCallSheet({ productionName: 'Afternoon Rain' });
    const second = createNewCallSheet({ productionName: 'Night Shift' });

    expect(upsertCallSheet(first).ok).toBe(true);
    expect(upsertCallSheet(second).ok).toBe(true);

    const loaded = loadCallSheets();
    expect(loaded).toHaveLength(2);
    expect(loaded.map((s) => s.productionName)).toContain('Afternoon Rain');
    expect(loaded.map((s) => s.productionName)).toContain('Night Shift');

    const updatedFirst: CallSheet = { ...first, location: 'Hackney Wick' };
    upsertCallSheet(updatedFirst);
    expect(loadCallSheets().find((s) => s.id === first.id)?.location).toBe('Hackney Wick');

    deleteCallSheetById(second.id);
    const afterDelete = loadCallSheets();
    expect(afterDelete).toHaveLength(1);
    expect(afterDelete[0].id).toBe(first.id);
  });

  it('avoids redundant localStorage writes when data is unchanged', () => {
    const sheet = createNewCallSheet({ productionName: 'Steady Cam' });
    const spy = vi.spyOn(Storage.prototype, 'setItem');

    saveCallSheets([sheet]);
    saveCallSheets([sheet]);

    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});

describe('URL snapshot sharing', () => {
  it('encodes and decodes a call sheet including Unicode characters', () => {
    const sheet = createNewCallSheet({
      productionName: 'Café Lumière — Day 4',
      location: 'Hackney Wick Canal Basin',
      notes: 'Quiet on set • Hot breakfast 06:00',
      scenes: [
        {
          id: 'sc-1',
          sceneNumber: 'SC 14',
          description: 'EXT. TOWPATH — Maya waits',
          scheduledTime: '07:30',
        },
      ],
      cast: [
        {
          id: 'cast-1',
          name: 'Nadia Kouri',
          character: 'Maya',
          callTime: '06:45',
        },
      ],
    });

    const encoded = encodeCallSheetSnapshot(sheet);
    const decoded = decodeCallSheetSnapshot(encoded);

    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.sheet.productionName).toBe('Café Lumière — Day 4');
      expect(decoded.sheet.scenes).toHaveLength(1);
      expect(decoded.sheet.cast).toHaveLength(1);
      expect(decoded.sheet.notes).toBe('Quiet on set • Hot breakfast 06:00');
    }
  });

  it('handles invalid share payloads gracefully', () => {
    expect(decodeCallSheetSnapshot('').ok).toBe(false);
    expect(decodeCallSheetSnapshot('!!!not-base64!!!').ok).toBe(false);
  });

  it('flags large URLs without truncating data', () => {
    const largeNotes = 'A'.repeat(MAX_RECOMMENDED_SHARE_URL_LENGTH);
    const sheet = createNewCallSheet({
      productionName: 'Large Sheet',
      notes: largeNotes,
    });

    const result = buildShareUrl(sheet, 'https://shooter.example.com');
    expect(result.isLarge).toBe(true);

    const url = new URL(result.url);
    const payload = url.searchParams.get('d') ?? '';
    const decoded = decodeCallSheetSnapshot(payload);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.sheet.notes).toBe(largeNotes);
    }
  });
});
