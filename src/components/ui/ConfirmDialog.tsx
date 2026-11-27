import { useEffect, useId, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
}

export function ConfirmDialog({
  open,
  title,
  description,
  cancelLabel,
  confirmLabel,
  onConfirm,
  onCancel,
  destructive = true,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
        cancelBtnRef.current?.focus();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      const result = dialog.returnValue;
      dialog.returnValue = '';
      if (result === 'confirm') {
        onConfirm();
      } else {
        onCancel();
      }
    };

    dialog.addEventListener('close', handleClose);
    return () => {
      dialog.removeEventListener('close', handleClose);
    };
  }, [onConfirm, onCancel]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descId}
    >
      <div className="p-6">
        <div className="flex items-start gap-4">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: destructive
                ? 'var(--accent-aim-soft)'
                : 'var(--accent-memory-soft)',
              borderColor: destructive
                ? 'var(--accent-aim)'
                : 'var(--accent-memory)',
              color: destructive
                ? 'var(--accent-aim-text)'
                : 'var(--accent-memory-text)',
            }}
            aria-hidden="true"
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="font-display text-lg font-semibold leading-snug">
              {title}
            </h2>
            <p
              id={descId}
              className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]"
            >
              {description}
            </p>
          </div>
        </div>

        <form method="dialog" className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            ref={cancelBtnRef}
            type="submit"
            value="cancel"
            autoFocus
            className="lab-transition min-h-[44px] cursor-pointer rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-interactive)]"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            value="confirm"
            className="lab-transition min-h-[44px] cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold active:scale-[0.98]"
            style={{
              backgroundColor: destructive
                ? 'var(--status-danger-solid)'
                : 'var(--accent-primary)',
              color: destructive
                ? 'var(--status-danger-ink)'
                : 'var(--accent-primary-ink)',
            }}
          >
            {confirmLabel}
          </button>
        </form>
      </div>
    </dialog>
  );
}
