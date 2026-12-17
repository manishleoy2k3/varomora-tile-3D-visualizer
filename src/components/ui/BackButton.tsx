import type { ButtonHTMLAttributes } from 'react';
import { ChevronLeft } from 'lucide-react';

interface BackButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
}

/**
 * Uniform back button matching the app's light-surface rounded-square style.
 */
export function BackButton({
  label = 'Go back',
  className = '',
  ...props
}: BackButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f0f4f8] text-[#0f3d5e] shadow-sm transition-colors hover:bg-[#e2e8f0] sm:h-10 sm:w-10 ${className}`.trim()}
      {...props}
    >
      <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
    </button>
  );
}
