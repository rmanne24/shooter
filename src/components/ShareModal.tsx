import { useEffect, useRef, useState } from 'react';
import type { CallSheet } from '../types/callSheet';
import { buildShareUrl } from '../utils/share';

interface ShareModalProps {
  isOpen: boolean;
  sheet: CallSheet;
  onClose: () => void;
}

export function ShareModal({ isOpen, sheet, onClose }: ShareModalProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setCopyStatus('idle');
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareResult = buildShareUrl(sheet, origin, import.meta.env.BASE_URL);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareResult.url);
      } else if (inputRef.current) {
        inputRef.current.select();
        document.execCommand('copy');
      } else {
        throw new Error('Clipboard unavailable');
      }
      setCopyStatus('copied');
    } catch {
      if (inputRef.current) {
        inputRef.current.select();
      }
      setCopyStatus('error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink-black/40 flex items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest border border-ink-black rounded-md p-gutter-lg max-w-md w-full flex flex-col gap-gutter-md">
        <div className="flex items-start justify-between">
          <div>
            <span className="font-mono text-mono-sm text-primary uppercase block">
              SHARE CALL SHEET
            </span>
            <h3 id="share-modal-title" className="font-headline text-headline-md text-on-surface mt-gutter-2xs">
              Share link generated
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-outline-variant hover:border-ink-black transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-sm text-on-surface-variant">
          Anyone with this link can view the mobile-ready call sheet without signing in.
        </p>

        {shareResult.isLarge && (
          <div
            role="alert"
            className="font-body text-body-sm text-on-error-container bg-error-container border border-error/30 px-gutter-sm py-gutter-xs rounded-sm"
          >
            This share link is {shareResult.length.toLocaleString()} characters long. Some messaging apps may not support very long URLs—consider printing or saving as PDF as well.
          </div>
        )}

        <div className="flex items-center gap-gutter-xs">
          <input
            ref={inputRef}
            type="text"
            readOnly
            value={shareResult.url}
            aria-label="Shareable call sheet URL"
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 bg-surface text-on-surface font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-gutter-md py-gutter-xs bg-primary text-on-primary border border-ink-black rounded-sm font-label text-label-md hover:bg-film-orange/90 transition-colors duration-state-change shrink-0"
          >
            Copy
          </button>
        </div>

        {copyStatus === 'copied' && (
          <span
            role="status"
            className="font-mono text-mono-sm text-on-secondary-container bg-secondary-container px-gutter-sm py-gutter-2xs rounded-sm"
          >
            Link copied to clipboard.
          </span>
        )}

        {copyStatus === 'error' && (
          <span
            role="alert"
            className="font-mono text-mono-sm text-on-error-container bg-error-container px-gutter-sm py-gutter-2xs rounded-sm"
          >
            Could not copy automatically. Press Ctrl+C / Cmd+C to copy the selected link.
          </span>
        )}
      </div>
    </div>
  );
}
