import { useEffect } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = '削除する',
  cancelLabel = 'キャンセル',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/45 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#111111] p-6 sm:p-8">
        <p className="font-mono text-[11px] tracking-[0.14em] text-[#777777] uppercase mb-2">
          CONFIRMATION
        </p>
        <h2 id="confirm-dialog-title" className="text-lg font-bold text-[#111111] mb-3">
          {title}
        </h2>
        <p className="text-sm leading-relaxed text-[#444444] mb-8">{message}</p>
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#D0D0D0]">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium tracking-[0.08em] border border-[#D0D0D0] bg-[#FFFFFF] text-[#111111] hover:border-[#111111] cursor-pointer transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-medium tracking-[0.08em] cursor-pointer transition-colors ${
              destructive
                ? 'bg-[#111111] text-[#FFFFFF] hover:bg-[#991B1B]'
                : 'bg-[#111111] text-[#FFFFFF] hover:bg-[#333333]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
