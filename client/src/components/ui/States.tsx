import { AlertCircle, Inbox, Loader2, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-lg border border-border bg-surface px-6 py-12 text-center"
    >
      <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
      <p className="mt-2.5 text-xs font-medium text-ink-secondary">{label}</p>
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
