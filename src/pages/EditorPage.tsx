import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CallSheetDocument } from '../components/CallSheetDocument';
import { DeleteModal } from '../components/DeleteModal';
import { ShareModal } from '../components/ShareModal';
import type { CallSheet, CastMember, Scene } from '../types/callSheet';
import { generateId } from '../utils/id';
import { createNewCallSheet, getCallSheetById, upsertCallSheet } from '../utils/storage';

type EditorStep = 'details' | 'scenes' | 'cast' | 'preview';

type PendingDelete =
  | { type: 'scene'; id: string; label: string }
  | { type: 'cast'; id: string; label: string }
  | null;

const STEPS: { id: EditorStep; num: string; label: string }[] = [
  { id: 'details', num: '01', label: 'Details' },
  { id: 'scenes', num: '02', label: 'Scenes' },
  { id: 'cast', num: '03', label: 'Cast' },
  { id: 'preview', num: '04', label: 'Preview' },
];

export function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [sheet, setSheet] = useState<CallSheet | null>(() => {
    if (!id) return null;
    return getCallSheetById(decodeURIComponent(id)) ?? null;
  });

  const [activeStep, setActiveStep] = useState<EditorStep>('details');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const saveTimerRef = useRef<number | null>(null);

  // Sync if route :id changes
  useEffect(() => {
    if (!id) {
      setSheet(null);
      return;
    }
    setSheet(getCallSheetById(decodeURIComponent(id)) ?? null);
    setActiveStep('details');
  }, [id]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const persistSheet = (nextSheet: CallSheet) => {
    setSheet(nextSheet);
    setSaveStatus('saving');
    const result = upsertCallSheet(nextSheet);
    if (!result.ok) {
      setSaveStatus('error');
      setSaveError(result.error ?? 'Save failed');
      return;
    }
    setSaveError(null);
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      setSaveStatus('saved');
    }, 350);
  };

  const updateField = <K extends keyof CallSheet>(field: K, value: CallSheet[K]) => {
    if (!sheet) return;
    persistSheet({
      ...sheet,
      [field]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddScene = () => {
    if (!sheet) return;
    const nextScene: Scene = {
      id: generateId(),
      sceneNumber: `SC ${sheet.scenes.length + 1}`,
      description: '',
      scheduledTime: '',
    };
    updateField('scenes', [...sheet.scenes, nextScene]);
  };

  const handleUpdateScene = (sceneId: string, field: keyof Omit<Scene, 'id'>, value: string) => {
    if (!sheet) return;
    updateField(
      'scenes',
      sheet.scenes.map((scene) =>
        scene.id === sceneId ? { ...scene, [field]: value } : scene
      )
    );
  };

  const handleAddCast = () => {
    if (!sheet) return;
    const nextMember: CastMember = {
      id: generateId(),
      name: '',
      character: '',
      callTime: '',
    };
    updateField('cast', [...sheet.cast, nextMember]);
  };

  const handleUpdateCast = (
    memberId: string,
    field: keyof Omit<CastMember, 'id'>,
    value: string
  ) => {
    if (!sheet) return;
    updateField(
      'cast',
      sheet.cast.map((member) =>
        member.id === memberId ? { ...member, [field]: value } : member
      )
    );
  };

  const handleConfirmDelete = () => {
    if (!sheet || !pendingDelete) return;
    if (pendingDelete.type === 'scene') {
      updateField(
        'scenes',
        sheet.scenes.filter((scene) => scene.id !== pendingDelete.id)
      );
    } else {
      updateField(
        'cast',
        sheet.cast.filter((member) => member.id !== pendingDelete.id)
      );
    }
    setPendingDelete(null);
  };

  const handleCreateReplacement = () => {
    const created = createNewCallSheet();
    upsertCallSheet(created);
    navigate(`/editor/${encodeURIComponent(created.id)}`);
  };

  if (!sheet) {
    return (
      <div className="min-h-screen flex flex-col bg-surface text-on-surface">
        <header className="bg-surface border-b border-outline-variant px-gutter-lg py-gutter-sm flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center px-gutter-xs py-gutter-2xs border border-ink-black rounded-xs bg-surface-container-low"
          >
            <span className="font-mono text-mono-sm font-medium tracking-widest text-on-surface uppercase">
              SHOOTER
            </span>
          </Link>
        </header>
        <main className="flex-1 flex items-center justify-center p-gutter-lg">
          <div className="max-w-md w-full bg-surface-container-lowest border border-ink-black rounded-sm p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
            <span className="font-mono text-mono-sm text-on-primary-container uppercase">
              NOT FOUND
            </span>
            <h1 className="font-headline text-headline-md text-on-surface">
              Call sheet not found
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant">
              This call sheet does not exist in local storage on this browser. It may have been deleted or created on another device.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-xs">
              <Link
                to="/"
                className="px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface text-on-surface font-label text-label-md hover:border-ink-black transition-colors duration-state-change"
              >
                Back to Productions
              </Link>
              <button
                type="button"
                onClick={handleCreateReplacement}
                className="px-gutter-md py-gutter-xs rounded border border-ink-black bg-primary text-on-primary font-label text-label-md hover:bg-film-orange/90 transition-colors duration-state-change"
              >
                New call sheet
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isProdNameEmpty = sheet.productionName.trim().length === 0;

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Minimal Top Navigation */}
      <header className="no-print sticky top-0 z-30 bg-surface border-b border-outline-variant px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md min-w-0">
          <Link
            to="/"
            className="inline-flex items-center gap-gutter-xs text-on-surface-variant hover:text-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-black rounded-sm shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-label text-label-md hidden sm:inline">Productions</span>
          </Link>
          <span className="w-px h-5 bg-outline-variant shrink-0" aria-hidden="true" />
          <Link
            to="/"
            className="inline-flex items-center px-gutter-xs py-gutter-2xs border border-ink-black rounded-xs bg-surface-container-low shrink-0"
          >
            <span className="font-mono text-mono-sm font-medium tracking-widest text-on-surface uppercase">
              SHOOTER
            </span>
          </Link>
          <span className="font-title text-title-md text-on-surface hidden md:inline truncate">
            {sheet.productionName.trim() || 'Untitled production'}
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          {/* Subtle Saved Status Indicator */}
          <span
            role="status"
            title={saveError ?? undefined}
            className={`inline-flex items-center gap-gutter-2xs px-gutter-xs py-gutter-2xs rounded-sm border ${
              saveStatus === 'error'
                ? 'bg-error-container text-on-error-container border-error/40'
                : 'bg-secondary-container text-on-secondary-container border-secondary'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                saveStatus === 'error' ? 'bg-error' : 'bg-on-secondary'
              }`}
              aria-hidden="true"
            />
            <span className="font-label text-label-sm">
              {saveStatus === 'saving'
                ? 'Saving...'
                : saveStatus === 'error'
                  ? 'Save error'
                  : 'Saved'}
            </span>
          </span>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-gutter-2xs px-gutter-sm py-gutter-xs rounded border border-outline-variant bg-surface-container-low text-on-surface hover:border-ink-black transition-colors duration-state-change font-label text-label-md"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              print
            </span>
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            type="button"
            onClick={() => setIsShareOpen(true)}
            className="inline-flex items-center gap-gutter-2xs px-gutter-md py-gutter-xs rounded border border-ink-black bg-primary text-on-primary hover:bg-film-orange/90 transition-colors duration-state-change font-label text-label-md"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              share
            </span>
            <span>Share</span>
          </button>
        </div>
      </header>

      {/* Main 42% / 58% Split Workspace */}
      <main className="flex-1 flex flex-col lg:flex-row">
        {/* LEFT 42%: Structured Editor */}
        <section
          aria-label="Call sheet editor"
          className="no-print w-full lg:w-[42%] bg-surface-container-low border-b lg:border-b-0 lg:border-r border-outline-variant flex flex-col"
        >
          {/* 4-Step Editor Navigation */}
          <div className="px-gutter-lg pt-gutter-md pb-gutter-sm border-b border-outline-variant bg-surface">
            <div role="tablist" aria-label="Editor steps" className="grid grid-cols-4 gap-gutter-xs">
              {STEPS.map((step) => {
                const active = activeStep === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveStep(step.id)}
                    className={`flex flex-col items-start px-gutter-sm py-gutter-xs rounded-sm border transition-colors duration-state-change ${
                      active
                        ? 'border-ink-black bg-primary text-on-primary'
                        : 'border-outline-variant bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:border-ink-black'
                    }`}
                  >
                    <span className="font-mono text-mono-sm">{step.num}</span>
                    <span className="font-label text-label-md">{step.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step Panels */}
          <div className="p-gutter-lg flex-1 overflow-y-auto">
            {/* STEP 01: DETAILS */}
            {activeStep === 'details' && (
              <div className="flex flex-col gap-gutter-md">
                <div className="pb-gutter-sm border-b border-outline-variant">
                  <span className="font-mono text-mono-sm text-on-primary-container uppercase block">
                    01 — PRODUCTION DETAILS
                  </span>
                  <h1 className="font-headline text-headline-md text-on-surface mt-gutter-2xs">
                    Set the scene
                  </h1>
                </div>

                <label className="flex flex-col gap-gutter-2xs">
                  <span className="font-label text-label-md text-on-surface">Production name</span>
                  <input
                    type="text"
                    value={sheet.productionName}
                    onChange={(e) => updateField('productionName', e.target.value)}
                    placeholder="e.g. Afternoon Rain"
                    className="w-full bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                  />
                  {isProdNameEmpty && (
                    <span className="font-body text-body-sm text-error" role="alert">
                      Production name is required for the call sheet header.
                    </span>
                  )}
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-gutter-2xs">
                    <span className="font-label text-label-md text-on-surface">Shoot day</span>
                    <input
                      type="text"
                      value={sheet.shootDay}
                      onChange={(e) => updateField('shootDay', e.target.value)}
                      placeholder="Day 01 of 12"
                      className="w-full bg-surface-container-lowest text-on-surface font-mono text-mono-md px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-2xs">
                    <span className="font-label text-label-md text-on-surface">Shoot date</span>
                    <input
                      type="text"
                      value={sheet.shootDate}
                      onChange={(e) => updateField('shootDate', e.target.value)}
                      placeholder="Thursday, 14 Oct 2026"
                      className="w-full bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-gutter-2xs">
                    <span className="font-label text-label-md text-on-surface">General crew call</span>
                    <input
                      type="text"
                      value={sheet.generalCallTime}
                      onChange={(e) => updateField('generalCallTime', e.target.value)}
                      placeholder="06:30"
                      className="w-full bg-surface-container-lowest text-on-surface font-mono text-mono-md px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-2xs">
                    <span className="font-label text-label-md text-on-surface">
                      Production location
                    </span>
                    <input
                      type="text"
                      value={sheet.location}
                      onChange={(e) => updateField('location', e.target.value)}
                      placeholder="Hackney Wick Canal Basin"
                      className="w-full bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-gutter-2xs">
                  <span className="font-label text-label-md text-on-surface">Address</span>
                  <input
                    type="text"
                    value={sheet.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    placeholder="14 White Post Lane, London E9 5EN"
                    className="w-full bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-2xs">
                  <span className="font-label text-label-md text-on-surface">Production notes</span>
                  <textarea
                    rows={3}
                    value={sheet.notes}
                    onChange={(e) => updateField('notes', e.target.value)}
                    placeholder="Unit base parking, catering times, safety notes..."
                    className="w-full bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                  />
                </label>

                <div className="pt-gutter-sm flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveStep('scenes')}
                    className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-md py-gutter-xs rounded border border-ink-black hover:bg-film-orange/90 transition-colors duration-state-change font-label text-label-lg"
                  >
                    <span>Next: Scenes</span>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 02: SCENES */}
            {activeStep === 'scenes' && (
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-end justify-between pb-gutter-sm border-b border-outline-variant">
                  <div>
                    <span className="font-mono text-mono-sm text-on-primary-container uppercase block">
                      02 — SCHEDULED SCENES
                    </span>
                    <h2 className="font-headline text-headline-md text-on-surface mt-gutter-2xs">
                      Build your day
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddScene}
                    className="inline-flex items-center gap-gutter-2xs bg-primary text-on-primary px-gutter-sm py-gutter-xs rounded border border-ink-black hover:bg-film-orange/90 transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      add
                    </span>
                    <span className="font-label text-label-md">Add scene</span>
                  </button>
                </div>

                {sheet.scenes.length === 0 ? (
                  <div className="border border-dashed border-outline rounded-sm p-gutter-lg text-center bg-surface">
                    <p className="font-title text-title-md text-on-surface">
                      No scenes scheduled yet.
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant mt-gutter-2xs mb-gutter-md">
                      Add your first scene to build the day&#39;s shooting order.
                    </p>
                    <button
                      type="button"
                      onClick={handleAddScene}
                      className="inline-flex items-center gap-gutter-2xs bg-primary text-on-primary px-gutter-md py-gutter-xs rounded border border-ink-black font-label text-label-md"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        add
                      </span>
                      <span>Add first scene</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col divide-y divide-outline-variant border border-outline-variant rounded-sm bg-surface-container-lowest">
                    {sheet.scenes.map((scene) => (
                      <div key={scene.id} className="p-gutter-sm flex flex-col gap-gutter-xs">
                        <div className="flex items-center gap-gutter-xs">
                          <input
                            type="text"
                            value={scene.scheduledTime}
                            onChange={(e) =>
                              handleUpdateScene(scene.id, 'scheduledTime', e.target.value)
                            }
                            placeholder="07:30"
                            aria-label="Scheduled time"
                            className="w-24 bg-surface text-on-surface font-mono text-mono-sm px-gutter-xs py-gutter-2xs rounded-xs border border-outline-variant tabular-nums focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                          />
                          <input
                            type="text"
                            value={scene.sceneNumber}
                            onChange={(e) =>
                              handleUpdateScene(scene.id, 'sceneNumber', e.target.value)
                            }
                            placeholder="SC 14"
                            aria-label="Scene number"
                            className="w-24 bg-surface text-primary font-mono text-mono-sm px-gutter-xs py-gutter-2xs rounded-xs border border-outline-variant focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({
                                type: 'scene',
                                id: scene.id,
                                label: scene.sceneNumber.trim() || 'this scene',
                              })
                            }
                            aria-label="Remove scene"
                            className="ml-auto inline-flex items-center justify-center w-7 h-7 rounded-xs text-on-surface-variant hover:text-error hover:bg-error-container transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </div>
                        <input
                          type="text"
                          value={scene.description}
                          onChange={(e) =>
                            handleUpdateScene(scene.id, 'description', e.target.value)
                          }
                          placeholder="EXT. LOCATION — Scene description"
                          aria-label="Scene description"
                          className="w-full bg-surface text-on-surface font-body text-body-sm px-gutter-xs py-gutter-2xs rounded-xs border border-outline-variant focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-gutter-sm flex justify-between">
                  <button
                    type="button"
                    onClick={() => setActiveStep('details')}
                    className="inline-flex items-center gap-gutter-xs bg-surface-container-low text-on-surface px-gutter-md py-gutter-xs rounded border border-outline-variant hover:border-ink-black font-label text-label-md"
                  >
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStep('cast')}
                    className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-md py-gutter-xs rounded border border-ink-black hover:bg-film-orange/90 font-label text-label-lg"
                  >
                    <span>Next: Cast</span>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 03: CAST */}
            {activeStep === 'cast' && (
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-end justify-between pb-gutter-sm border-b border-outline-variant">
                  <div>
                    <span className="font-mono text-mono-sm text-on-primary-container uppercase block">
                      03 — CAST CALL TIMES
                    </span>
                    <h2 className="font-headline text-headline-md text-on-surface mt-gutter-2xs">
                      Organise cast
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddCast}
                    className="inline-flex items-center gap-gutter-2xs bg-primary text-on-primary px-gutter-sm py-gutter-xs rounded border border-ink-black hover:bg-film-orange/90 transition-colors duration-state-change font-label text-label-md"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      add
                    </span>
                    <span>Add cast member</span>
                  </button>
                </div>

                {sheet.cast.length === 0 ? (
                  <div className="border border-dashed border-outline rounded-sm p-gutter-lg text-center bg-surface">
                    <p className="font-title text-title-md text-on-surface">
                      No cast members added yet.
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant mt-gutter-2xs mb-gutter-md">
                      Add actors, character names, and individual call times.
                    </p>
                    <button
                      type="button"
                      onClick={handleAddCast}
                      className="inline-flex items-center gap-gutter-2xs bg-primary text-on-primary px-gutter-md py-gutter-xs rounded border border-ink-black font-label text-label-md"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        add
                      </span>
                      <span>Add first cast member</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-gutter-sm">
                    {sheet.cast.map((member) => (
                      <div
                        key={member.id}
                        className="p-gutter-sm bg-surface-container-lowest border border-outline-variant rounded-sm flex flex-col gap-gutter-xs"
                      >
                        <div className="flex items-center justify-between gap-gutter-xs">
                          <input
                            type="text"
                            value={member.name}
                            onChange={(e) => handleUpdateCast(member.id, 'name', e.target.value)}
                            placeholder="Actor name"
                            aria-label="Actor name"
                            className="flex-1 min-w-0 bg-surface text-on-surface font-title text-title-md px-gutter-xs py-gutter-2xs rounded-xs border border-outline-variant focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                          />
                          <div className="flex items-center gap-gutter-2xs shrink-0">
                            <span className="font-mono text-mono-sm text-on-surface-variant">
                              CALL
                            </span>
                            <input
                              type="text"
                              value={member.callTime}
                              onChange={(e) =>
                                handleUpdateCast(member.id, 'callTime', e.target.value)
                              }
                              placeholder="06:45"
                              aria-label="Individual call time"
                              className="w-20 bg-secondary-container text-on-secondary-container font-mono text-mono-md px-gutter-xs py-gutter-2xs rounded-xs border border-secondary tabular-nums text-center focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({
                                type: 'cast',
                                id: member.id,
                                label: member.name.trim() || 'this cast member',
                              })
                            }
                            aria-label="Remove cast member"
                            className="inline-flex items-center justify-center w-7 h-7 rounded-xs text-on-surface-variant hover:text-error hover:bg-error-container transition-colors shrink-0"
                          >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </div>
                        <input
                          type="text"
                          value={member.character}
                          onChange={(e) =>
                            handleUpdateCast(member.id, 'character', e.target.value)
                          }
                          placeholder="Character name"
                          aria-label="Character name"
                          className="w-full bg-surface text-on-surface-variant font-body text-body-sm px-gutter-xs py-gutter-2xs rounded-xs border border-outline-variant focus:border-ink-black focus:ring-1 focus:ring-ink-black focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-gutter-sm flex justify-between">
                  <button
                    type="button"
                    onClick={() => setActiveStep('scenes')}
                    className="inline-flex items-center gap-gutter-xs bg-surface-container-low text-on-surface px-gutter-md py-gutter-xs rounded border border-outline-variant hover:border-ink-black font-label text-label-md"
                  >
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStep('preview')}
                    className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-md py-gutter-xs rounded border border-ink-black hover:bg-film-orange/90 font-label text-label-lg"
                  >
                    <span>Next: Preview</span>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 04: PREVIEW & DISTRIBUTE */}
            {activeStep === 'preview' && (
              <div className="flex flex-col gap-gutter-lg">
                <div className="pb-gutter-sm border-b border-outline-variant">
                  <span className="font-mono text-mono-sm text-on-primary-container uppercase block">
                    04 — DISTRIBUTE
                  </span>
                  <h2 className="font-headline text-headline-md text-on-surface mt-gutter-2xs">
                    Send the call
                  </h2>
                </div>

                <p className="font-body text-body-md text-on-surface-variant">
                  Your call sheet on the right is formatted for A4 printing and mobile viewing. Share a live link with cast and crew or print physical copies for unit base.
                </p>

                <div className="flex flex-col gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full inline-flex items-center justify-center gap-gutter-xs bg-surface-container-lowest text-on-surface px-gutter-md py-gutter-sm rounded border border-ink-black hover:bg-surface-container transition-colors duration-state-change font-label text-label-lg"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      print
                    </span>
                    <span>Print call sheet (A4)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsShareOpen(true)}
                    className="w-full inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary px-gutter-md py-gutter-sm rounded border border-ink-black hover:bg-film-orange/90 transition-colors duration-state-change font-label text-label-lg"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      link
                    </span>
                    <span>Share live call sheet link</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStep('details')}
                    className="w-full inline-flex items-center justify-center gap-gutter-xs bg-transparent text-on-surface-variant px-gutter-md py-gutter-sm rounded hover:text-on-surface hover:bg-surface-container transition-colors duration-state-change font-label text-label-md"
                  >
                    <span>Return to editing</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT 58%: Live Printable Call Sheet Preview */}
        <section
          aria-label="Live call sheet preview"
          className="print-only-sheet w-full lg:w-[58%] bg-surface p-gutter-lg md:p-gutter-2xl overflow-y-auto flex flex-col items-center"
        >
          <div className="no-print w-full max-w-2xl flex items-center justify-between mb-gutter-sm">
            <span className="font-mono text-mono-sm text-on-surface-variant uppercase">
              LIVE A4 CALL SHEET PREVIEW
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">AUTO-UPDATES</span>
          </div>

          <CallSheetDocument sheet={sheet} />
        </section>
      </main>

      <ShareModal isOpen={isShareOpen} sheet={sheet} onClose={() => setIsShareOpen(false)} />

      <DeleteModal
        isOpen={pendingDelete !== null}
        title={`Remove ${pendingDelete?.label ?? 'item'}?`}
        description="It will be removed from the live call sheet immediately."
        confirmLabel="Remove"
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
