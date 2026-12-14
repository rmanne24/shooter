import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DeleteModal } from '../components/DeleteModal';
import type { CallSheet } from '../types/callSheet';
import {
  createNewCallSheet,
  deleteCallSheetById,
  loadCallSheets,
  upsertCallSheet,
} from '../utils/storage';

function formatUpdatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [sheets, setSheets] = useState<CallSheet[]>(() => loadCallSheets());
  const [deleteTarget, setDeleteTarget] = useState<CallSheet | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);

  const handleCreateNew = () => {
    const newSheet = createNewCallSheet();
    const result = upsertCallSheet(newSheet);
    if (!result.ok) {
      setStorageError(result.error ?? 'Unable to save new call sheet.');
      return;
    }
    navigate(`/editor/${encodeURIComponent(newSheet.id)}`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const result = deleteCallSheetById(deleteTarget.id);
    if (!result.ok) {
      setStorageError(result.error ?? 'Unable to delete call sheet.');
    } else {
      setSheets(loadCallSheets());
    }
    setDeleteTarget(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <Link
            to="/"
            className="inline-flex items-center px-gutter-xs py-gutter-2xs border border-ink-black rounded-xs bg-surface-container-low"
          >
            <span className="font-mono text-mono-sm font-medium tracking-widest text-on-surface uppercase">
              SHOOTER
            </span>
          </Link>
          <span className="w-px h-5 bg-outline-variant hidden sm:inline-block" aria-hidden="true" />
          <span className="font-mono text-mono-sm text-on-surface-variant uppercase hidden sm:inline">
            CALL SHEET STUDIO
          </span>
        </div>

        <button
          type="button"
          onClick={handleCreateNew}
          className="inline-flex items-center gap-gutter-2xs px-gutter-md py-gutter-xs rounded border border-ink-black bg-primary text-on-primary hover:bg-film-orange/90 transition-colors duration-state-change font-label text-label-md"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            add
          </span>
          <span>New call sheet</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
          <div>
            <span className="font-mono text-mono-sm text-on-primary-container uppercase block">
              PRODUCTIONS
            </span>
            <h1 className="font-headline text-headline-lg text-on-surface mt-gutter-2xs">
              Call sheets
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-gutter-2xs">
              Create, schedule, print, and share daily call sheets with cast and crew.
            </p>
          </div>
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {sheets.length} {sheets.length === 1 ? 'CALL SHEET' : 'CALL SHEETS'}
          </span>
        </div>

        {storageError && (
          <div
            role="alert"
            className="bg-error-container text-on-error-container border border-error/40 rounded-sm px-gutter-md py-gutter-sm font-body text-body-sm"
          >
            {storageError}
          </div>
        )}

        {sheets.length === 0 ? (
          <section
            aria-label="Empty call sheets"
            className="border border-dashed border-outline rounded-sm p-gutter-2xl text-center bg-surface-container-low flex flex-col items-center"
          >
            <span
              className="material-symbols-outlined text-[32px] text-on-surface-variant mb-gutter-sm"
              aria-hidden="true"
            >
              description
            </span>
            <h2 className="font-headline text-headline-md text-on-surface">
              No call sheets yet
            </h2>
            <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs max-w-md">
              Start your first shoot day to enter production details, schedule scenes chronologically, and assign cast call times.
            </p>
            <button
              type="button"
              onClick={handleCreateNew}
              className="mt-gutter-lg inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-md py-gutter-xs rounded border border-ink-black hover:bg-film-orange/90 transition-colors duration-state-change font-label text-label-lg"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span>Create your first call sheet</span>
            </button>
          </section>
        ) : (
          <section aria-label="Saved call sheets" className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {sheets.map((sheet) => (
              <article
                key={sheet.id}
                className="bg-surface-container-lowest border border-outline-variant hover:border-ink-black transition-colors duration-state-change rounded-sm p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <span className="font-mono text-mono-sm text-on-surface-variant uppercase">
                      {sheet.shootDay.trim() || 'UNSCHEDULED'}
                    </span>
                    <span className="font-mono text-mono-sm px-gutter-xs py-gutter-2xs rounded-xs bg-secondary-container text-on-secondary-container border border-secondary tabular-nums">
                      CALL {sheet.generalCallTime.trim() || '—'}
                    </span>
                  </div>

                  <h2 className="font-headline text-headline-md text-on-surface break-words">
                    {sheet.productionName.trim() || 'Untitled Production'}
                  </h2>

                  <div className="flex flex-col gap-gutter-2xs font-body text-body-sm text-on-surface-variant">
                    <span>{sheet.shootDate.trim() || 'Date TBD'}</span>
                    <span>{sheet.location.trim() || 'Location TBD'}</span>
                  </div>
                </div>

                <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    <span>{sheet.scenes.length} SC</span>
                    <span>·</span>
                    <span>{sheet.cast.length} CAST</span>
                    {sheet.updatedAt && (
                      <>
                        <span className="hidden sm:inline">·</span>
                        <span className="hidden sm:inline">{formatUpdatedAt(sheet.updatedAt)}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sheet)}
                      aria-label={`Delete ${sheet.productionName.trim() || 'Untitled Production'}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-xs border border-outline-variant text-on-surface-variant hover:text-error hover:border-error hover:bg-error-container transition-colors duration-state-change"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                    <Link
                      to={`/editor/${encodeURIComponent(sheet.id)}`}
                      className="inline-flex items-center gap-gutter-2xs px-gutter-sm py-gutter-xs rounded border border-ink-black bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors duration-state-change font-label text-label-md"
                    >
                      <span>Open</span>
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      <DeleteModal
        isOpen={deleteTarget !== null}
        title={`Delete ${deleteTarget?.productionName.trim() || 'this call sheet'}?`}
        description="This call sheet and all of its scheduled scenes and cast calls will be permanently removed from this browser."
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
