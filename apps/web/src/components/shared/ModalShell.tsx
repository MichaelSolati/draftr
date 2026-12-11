import {X} from 'lucide-react';
import React, {useEffect} from 'react';

export interface ModalShellProps {
  isOpen: boolean;
  title: string;
  icon?: React.ReactNode;
  maxWidthClass?: string;
  maxHeightClass?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Accessible modal container that closes on backdrop click, close button click,
 * or the `Escape` key.
 */
export const ModalShell: React.FC<ModalShellProps> = ({
  isOpen,
  title,
  icon,
  maxWidthClass = 'max-w-2xl',
  maxHeightClass = 'max-h-[85vh]',
  onClose,
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${maxWidthClass} rounded-xl border border-border bg-card shadow-2xl flex flex-col ${maxHeightClass} overflow-hidden text-foreground`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5 bg-muted/30">
          <div className="flex items-center gap-2">
            {icon}
            <h3 className="font-semibold text-sm">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            title={`Close ${title}`}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
