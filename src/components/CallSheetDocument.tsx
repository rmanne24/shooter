import type { CallSheet } from '../types/callSheet';
import { sortCastByCallTime, sortScenesChronologically } from '../utils/time';

interface CallSheetDocumentProps {
  sheet: CallSheet;
}

export function CallSheetDocument({ sheet }: CallSheetDocumentProps) {
  const sortedScenes = sortScenesChronologically(sheet.scenes);
  const sortedCast = sortCastByCallTime(sheet.cast);

  const shootDayLabel = sheet.shootDay.trim()
    ? `CALL SHEET · ${sheet.shootDay.trim().toUpperCase()}`
    : 'CALL SHEET';

  return (
    <article className="print-document w-full max-w-2xl bg-document-paper text-on-document-paper border border-ink-black p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
      {/* Document Header */}
      <header className="print-avoid-break flex items-start justify-between gap-gutter-md pb-gutter-md border-b-2 border-ink-black">
        <div className="min-w-0">
          <span className="font-mono text-mono-sm text-on-surface-variant uppercase block">
            {shootDayLabel}
          </span>
          <h2 className="font-headline text-headline-lg text-on-document-paper mt-gutter-2xs break-words">
            {sheet.productionName.trim() || 'Untitled Production'}
          </h2>
          <p className="font-body text-body-md text-on-surface-variant mt-gutter-2xs">
            {sheet.shootDate.trim() || 'Date TBD'}
          </p>
        </div>
        <div className="text-right border-2 border-ink-black px-gutter-md py-gutter-sm shrink-0">
          <span className="font-mono text-mono-sm text-on-surface-variant uppercase block">
            GENERAL CREW CALL
          </span>
          <span className="font-mono text-display-md-mobile text-on-document-paper tabular-nums font-medium block mt-gutter-2xs">
            {sheet.generalCallTime.trim() || '—'}
          </span>
        </div>
      </header>

      {/* Location Block */}
      <div className="print-avoid-break grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div>
          <span className="font-mono text-mono-sm font-medium text-on-document-paper uppercase block">
            PRODUCTION LOCATION
          </span>
          <p className="font-title text-title-lg text-on-document-paper mt-gutter-2xs">
            {sheet.location.trim() || '—'}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant mt-gutter-2xs">
            {sheet.address.trim() || '—'}
          </p>
        </div>
        <div className="sm:text-right">
          <span className="font-mono text-mono-sm font-medium text-on-document-paper uppercase block">
            DOCUMENT STATUS
          </span>
          <p className="font-mono text-mono-md text-on-document-paper mt-gutter-2xs">
            FINAL DISTRIBUTION
          </p>
          <p className="font-body text-body-sm text-on-surface-variant mt-gutter-2xs">
            All times 24-hour local
          </p>
        </div>
      </div>

      {/* Chronological Scenes Table */}
      <div>
        <div className="flex items-center justify-between mb-gutter-xs">
          <h3 className="font-mono text-mono-sm font-medium text-on-document-paper uppercase tracking-wider">
            SCHEDULED SCENES
          </h3>
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {sortedScenes.length} {sortedScenes.length === 1 ? 'SCENE' : 'SCENES'}
          </span>
        </div>
        <div className="border border-ink-black">
          <div className="grid grid-cols-12 bg-surface-container-low border-b border-ink-black px-gutter-sm py-gutter-xs font-mono text-mono-sm text-on-document-paper">
            <span className="col-span-2">TIME</span>
            <span className="col-span-2">SCENE</span>
            <span className="col-span-8">SET &amp; DESCRIPTION</span>
          </div>
          <div className="divide-y divide-outline-variant">
            {sortedScenes.length === 0 ? (
              <div className="px-gutter-sm py-gutter-md font-body text-body-sm text-on-surface-variant">
                No scenes scheduled.
              </div>
            ) : (
              sortedScenes.map((scene) => (
                <div
                  key={scene.id}
                  className="print-avoid-break grid grid-cols-12 px-gutter-sm py-gutter-xs items-baseline gap-gutter-xs"
                >
                  <span className="col-span-2 font-mono text-mono-sm text-on-document-paper tabular-nums">
                    {scene.scheduledTime.trim() || '—'}
                  </span>
                  <span className="col-span-2 font-mono text-mono-sm font-medium text-on-document-paper">
                    {scene.sceneNumber.trim() || '—'}
                  </span>
                  <span className="col-span-8 font-body text-body-sm text-on-document-paper break-words">
                    {scene.description.trim() || '—'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Cast Call Table */}
      <div>
        <div className="flex items-center justify-between mb-gutter-xs">
          <h3 className="font-mono text-mono-sm font-medium text-on-document-paper uppercase tracking-wider">
            CAST CALL TIMES
          </h3>
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {sortedCast.length} CAST
          </span>
        </div>
        <div className="border border-ink-black">
          <div className="grid grid-cols-12 bg-surface-container-low border-b border-ink-black px-gutter-sm py-gutter-xs font-mono text-mono-sm text-on-document-paper">
            <span className="col-span-5">ACTOR</span>
            <span className="col-span-4">CHARACTER</span>
            <span className="col-span-3 text-right">CALL TIME</span>
          </div>
          <div className="divide-y divide-outline-variant">
            {sortedCast.length === 0 ? (
              <div className="px-gutter-sm py-gutter-md font-body text-body-sm text-on-surface-variant">
                No cast calls listed.
              </div>
            ) : (
              sortedCast.map((member) => (
                <div
                  key={member.id}
                  className="print-avoid-break grid grid-cols-12 px-gutter-sm py-gutter-xs items-center gap-gutter-xs"
                >
                  <span className="col-span-5 font-title text-title-md text-on-document-paper break-words">
                    {member.name.trim() || '—'}
                  </span>
                  <span className="col-span-4 font-body text-body-sm text-on-surface-variant break-words">
                    {member.character.trim() || '—'}
                  </span>
                  <span className="col-span-3 text-right font-mono text-mono-md font-medium text-on-document-paper tabular-nums">
                    {member.callTime.trim() || '—'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Production Notes */}
      <div className="print-avoid-break pt-gutter-sm border-t border-outline-variant">
        <span className="font-mono text-mono-sm font-medium text-on-document-paper uppercase block mb-gutter-2xs">
          PRODUCTION NOTES
        </span>
        <p className="font-body text-body-sm text-on-document-paper whitespace-pre-line break-words">
          {sheet.notes.trim() || 'No production notes.'}
        </p>
      </div>
    </article>
  );
}
