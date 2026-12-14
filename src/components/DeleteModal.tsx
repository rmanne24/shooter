import { useEffect } from 'react';

interface DeleteModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Remove',
  onCancel,
  onConfirm,
}: DeleteModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink-black/40 flex items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-surface-container-lowest border border-ink-black rounded-md p-gutter-lg max-w-sm w-full flex flex-col gap-gutter-md">
        <h3 id="delete-modal-title" className="font-headline text-headline-md text-on-surface">
          {title}
        </h3>
        <p className="font-body text-body-sm text-on-surface-variant">{description}</p>
        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            onClick={onCancel}
            className="px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface text-on-surface font-label text-label-md hover:border-ink-black transition-colors duration-state-change"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-gutter-md py-gutter-xs rounded border border-error bg-error text-on-error font-label text-label-md hover:bg-error/90 transition-colors duration-state-change"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
