import { AlertCircle, Inbox, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';

function EnvelopeLoader() {
  return (
    <svg
      viewBox="0 0 96 84"
      className="h-16 w-20 overflow-visible text-ink"
      fill="none"
      aria-hidden="true"
    >
      <g className="bt-env-tilt">
        {/* Burst lines above letter */}
        <g className="bt-env-sparks text-accent" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <line x1="30" y1="8" x2="26" y2="3" />
          <line x1="48" y1="5" x2="48" y2="0" />
          <line x1="66" y1="8" x2="70" y2="3" />
        </g>

        {/* Back interior of envelope */}
        <rect
          x="14"
          y="34"
          width="68"
          height="42"
          rx="6"
          className="fill-surface stroke-current"
          strokeWidth="2.5"
        />

        {/* Top flap (flips open behind the letter) */}
        <path
          className="bt-env-flap fill-surface stroke-current"
          d="M15 35 L48 58 L81 35 Z"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Pop-up letter card */}
        <g className="bt-env-letter">
          <rect
            x="21"
            y="22"
            width="54"
            height="36"
            rx="5"
            className="fill-surface stroke-current"
            strokeWidth="2.4"
          />
          <line x1="31" y1="33" x2="65" y2="33" className="stroke-accent" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="31" y1="41" x2="55" y2="41" className="stroke-ink-muted" strokeWidth="2.2" strokeLinecap="round" />
        </g>

        {/* Front lower pocket masking the bottom of the letter */}
        <path
          d="M14 40 L14 70 A6 6 0 0 0 20 76 L76 76 A6 6 0 0 0 82 70 L82 40 L52 60 A7 7 0 0 1 44 60 Z"
          className="fill-surface stroke-current"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Bottom diagonal fold creases */}
        <path
          d="M16 74 L38 56 M80 74 L58 56"
          className="stroke-current"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function LinearBarLoader() {
  return (
    <div
      className="h-1.5 w-48 overflow-hidden rounded-full bg-slate-200"
      aria-hidden="true"
    >
      <div className="bt-linear-bar h-full rounded-full bg-slate-600" />
    </div>
  );
}

export function LoadingState({
  label = 'Loading...',
  variant = 'bar'
}: {
  label?: string;
  variant?: 'bar' | 'envelope';
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-lg border border-border bg-surface px-6 py-10 text-center"
    >
      {variant === 'envelope' ? <EnvelopeLoader /> : <LinearBarLoader />}
      <p className="mt-3 text-xs font-medium text-ink-secondary">{label}</p>
    </div>
  );
}

interface EmptyStateProps {
  icon?: LucideIcon;
  title?: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({
  icon: Icon = Inbox,
  title = 'No items yet',
  description = 'Items will appear here once created.',
  action
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-surface px-6 py-12 text-center">
      <div className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-canvas text-ink-muted">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-sm font-medium text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-ink-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Unable to load data',
  message = 'Something went wrong while fetching this view.',
  onRetry
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-lg border border-red-200 bg-surface px-6 py-10 text-center"
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600">
        <AlertCircle className="h-4 w-4" aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-sm font-medium text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-ink-muted">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
