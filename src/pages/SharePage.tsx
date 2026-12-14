import { Link, useSearchParams } from 'react-router-dom';
import { CallSheetDocument } from '../components/CallSheetDocument';
import { decodeCallSheetSnapshot } from '../utils/share';

export function SharePage() {
  const [searchParams] = useSearchParams();
  const payload = searchParams.get('d') ?? '';
  const result = decodeCallSheetSnapshot(payload);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Minimal Read-Only Top Bar */}
      <header className="no-print sticky top-0 z-30 bg-surface border-b border-outline-variant px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <Link
            to="/"
            className="inline-flex items-center px-gutter-xs py-gutter-2xs border border-ink-black rounded-xs bg-surface-container-low"
          >
            <span className="font-mono text-mono-sm font-medium tracking-widest text-on-surface uppercase">
              SHOOTER
            </span>
          </Link>
          <span className="font-mono text-mono-sm text-on-surface-variant uppercase hidden sm:inline">
            READ-ONLY CALL SHEET
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          {result.ok && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-gutter-2xs px-gutter-sm py-gutter-xs rounded border border-ink-black bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors duration-state-change font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                print
              </span>
              <span>Print / PDF</span>
            </button>
          )}
          <Link
            to="/"
            className="inline-flex items-center gap-gutter-2xs px-gutter-md py-gutter-xs rounded border border-ink-black bg-primary text-on-primary hover:bg-film-orange/90 transition-colors duration-state-change font-label text-label-md"
          >
            <span>Open SHOOTER</span>
          </Link>
        </div>
      </header>

      <main className="print-only-sheet flex-1 p-gutter-lg md:p-gutter-2xl flex flex-col items-center">
        {result.ok ? (
          <CallSheetDocument sheet={result.sheet} />
        ) : (
          <div className="max-w-md w-full bg-surface-container-lowest border border-ink-black rounded-sm p-gutter-xl text-center flex flex-col items-center gap-gutter-md mt-gutter-xl">
            <span className="font-mono text-mono-sm text-error uppercase">
              UNABLE TO LOAD CALL SHEET
            </span>
            <h1 className="font-headline text-headline-md text-on-surface">
              Invalid or incomplete share link
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant">{result.error}</p>
            <Link
              to="/"
              className="mt-gutter-xs px-gutter-md py-gutter-xs rounded border border-ink-black bg-primary text-on-primary font-label text-label-md hover:bg-film-orange/90 transition-colors duration-state-change"
            >
              Go to SHOOTER Dashboard
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
