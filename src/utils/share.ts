import type { CallSheet } from '../types/callSheet';
import { sanitizeCallSheet } from './storage';

export const MAX_RECOMMENDED_SHARE_URL_LENGTH = 8000;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(base64Url: string): Uint8Array {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLength);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export interface ShareLinkResult {
  url: string;
  length: number;
  isLarge: boolean;
}

export function encodeCallSheetSnapshot(sheet: CallSheet): string {
  const json = JSON.stringify(sheet);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function buildShareUrl(
  sheet: CallSheet,
  origin: string,
  basePath = '/'
): ShareLinkResult {
  const payload = encodeCallSheetSnapshot(sheet);
  const cleanOrigin = origin.replace(/\/+$/, '');
  const normalizedBase =
    basePath === '/' ? '' : `/${basePath.replace(/^\/+|\/+$/g, '')}`;
  const url = `${cleanOrigin}${normalizedBase}/share/${encodeURIComponent(sheet.id)}?d=${payload}`;
  return {
    url,
    length: url.length,
    isLarge: url.length > MAX_RECOMMENDED_SHARE_URL_LENGTH,
  };
}

export type DecodeResult =
  | { ok: true; sheet: CallSheet }
  | { ok: false; error: string };

export function decodeCallSheetSnapshot(encoded: string): DecodeResult {
  if (!encoded || !encoded.trim()) {
    return { ok: false, error: 'Missing call sheet snapshot data in the share link.' };
  }

  try {
    const bytes = base64UrlToBytes(encoded.trim());
    const json = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(json);
    const sheet = sanitizeCallSheet(parsed);
    if (!sheet) {
      return { ok: false, error: 'The shared call sheet data is malformed.' };
    }
    return { ok: true, sheet };
  } catch {
    return {
      ok: false,
      error: 'Unable to decode this call sheet link. The URL may be incomplete or corrupted.',
    };
  }
}
