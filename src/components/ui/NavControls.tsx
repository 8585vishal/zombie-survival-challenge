import React from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';

interface NavButtonProps {
  onClick: () => void;
  label?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Consistent touch-friendly Back button with left-arrow icon and label.
 */
export const BackButton: React.FC<NavButtonProps> = ({
  onClick,
  label = 'Back',
  disabled = false,
  ariaLabel,
  className = '',
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={() => {
      if (disabled) return;
      soundEngine.play('uiClick');
      onClick();
    }}
    aria-label={ariaLabel || label}
    className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-bold uppercase tracking-wider transition active:scale-95 shrink-0 ${
      disabled
        ? 'bg-zinc-900/50 border-zinc-800 text-zinc-600 cursor-not-allowed'
        : 'bg-zinc-800/95 hover:bg-zinc-700 border-zinc-700 text-zinc-100 shadow-sm'
    } ${className}`}
  >
    <ArrowLeft className="w-4 h-4 shrink-0" />
    <span>{label}</span>
  </button>
);

/**
 * Consistent touch-friendly top-right Close (X) icon button.
 */
export const CloseButton: React.FC<NavButtonProps> = ({
  onClick,
  ariaLabel = 'Close panel',
  className = '',
}) => (
  <button
    type="button"
    onClick={() => {
      soundEngine.play('uiClick');
      onClick();
    }}
    aria-label={ariaLabel}
    title={ariaLabel}
    className={`inline-flex items-center justify-center min-w-[40px] min-h-[40px] p-2 rounded-lg bg-zinc-800/95 hover:bg-red-700/80 border border-zinc-700 hover:border-red-500 text-zinc-200 hover:text-white transition active:scale-95 shrink-0 ${className}`}
  >
    <X className="w-4 h-4" />
  </button>
);

interface ModalHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onBack: () => void;
  onClose?: () => void;
  backLabel?: string;
}

/**
 * Consistent pinned modal header with top-left Back button, centered title,
 * and top-right Close (X) button.
 */
export const ModalHeader: React.FC<ModalHeaderProps> = ({
  title,
  subtitle,
  onBack,
  onClose,
  backLabel = 'Back',
}) => (
  <div className="flex items-center justify-between gap-2.5 border-b border-zinc-800 pb-3 shrink-0">
    <BackButton onClick={onBack} label={backLabel} />
    <div className="flex-1 min-w-0 text-center px-1">
      <div className="font-display text-lg sm:text-2xl font-bold uppercase text-white leading-tight truncate">
        {title}
      </div>
      {subtitle && (
        <div className="text-[11px] sm:text-xs text-zinc-400 truncate mt-0.5">{subtitle}</div>
      )}
    </div>
    <CloseButton onClick={onClose ?? onBack} ariaLabel="Close screen" />
  </div>
);
