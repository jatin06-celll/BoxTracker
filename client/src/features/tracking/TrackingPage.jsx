import { useQuery } from '@tanstack/react-query';
import { Activity, MousePointerClick, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { extractApiError } from '../../api/client';
import { listTrackingEventsRequest } from '../../api/tracking.api';
import { Badge, Table } from '../../components/ui';
import { formatDateTime } from '../../utils/dateFormat';

const CLASSIFICATION_BADGE = {
  likely_human: 'success',
  proxy_or_mpp: 'blue',
  bot_or_scanner: 'warning',
  unknown: 'neutral'
};

const CLASSIFICATION_LABEL = {
  likely_human: 'Likely Human',
  proxy_or_mpp: 'Proxy / MPP',
  bot_or_scanner: 'Bot / Scanner',
  unknown: 'Unknown'
};

export function TrackingPage() {
  const [eventType, setEventType] = useState('');
  const [classification, setClassification] = useState('');

  const eventsQuery = useQuery({
    queryKey: ['tracking-events', eventType, classification],
    queryFn: () =>
      listTrackingEventsRequest({
        page: 1,
        limit: 30,
        eventType: eventType || undefined,
        classification: classification || undefined
      })
  });

  const columns = [
    {
      key: 'eventType',
      header: 'Event',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 font-medium capitalize text-ink">
          {row.eventType === 'click' ? (
            <MousePointerClick className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          ) : (
            <Activity className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          )}
          {row.eventType}
        </span>
      )
    },
    {
      key: 'emailSubject',
      header: 'Email / Recipient',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.emailSubject || 'Email'}</p>
          <p className="text-[11px] text-ink-muted">{row.recipientEmail || '—'}</p>
        </div>
      )
    },
    {
      key: 'classification',
      header: 'Signal Quality',
      render: (row) => (
        <div>
          <Badge variant={CLASSIFICATION_BADGE[row.classification] || 'neutral'}>
            {CLASSIFICATION_LABEL[row.classification] || row.classification}
          </Badge>
          {row.classificationReason && (
            <p className="mt-0.5 text-[11px] text-ink-muted">{row.classificationReason}</p>
          )}
        </div>
      )
    },
    {
      key: 'destinationUrl',
      header: 'Target URL',
      render: (row) =>
        row.destinationUrl ? (
          <span className="block max-w-[200px] truncate font-mono text-[11px] text-ink-secondary">
            {row.destinationUrl}
          </span>
        ) : (
          '—'
        )
    },
    {
      key: 'occurredAt',
      header: 'Recorded At',
      render: (row) => formatDateTime(row.occurredAt)
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-ink">Tracked Emails</h1>
          <p className="mt-0.5 text-xs text-ink-muted">
            Inspect raw open pixel and click-redirect events with automated scanner and proxy qualification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by event type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Events</option>
            <option value="open">Opens</option>
            <option value="click">Clicks</option>
          </select>

          <select
            aria-label="Filter by signal classification"
            value={classification}
            onChange={(e) => setClassification(e.target.value)}
            className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Classifications</option>
            <option value="likely_human">Likely Human</option>
            <option value="proxy_or_mpp">Proxy / MPP</option>
            <option value="bot_or_scanner">Bot / Scanner</option>
            <option value="unknown">Unknown</option>
          </select>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-md border border-border bg-surface px-3.5 py-2.5 text-xs text-ink-secondary">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        <p>
          <strong>Engagement Qualification:</strong> An open pixel hit does not prove a human read
          an email. BoxTracker separates <em>Likely Human</em> events from{' '}
          <em>Proxy / Apple MPP</em> pre-fetches and <em>Bot / Security Scanner</em> requests.
        </p>
      </div>

      <Table
        columns={columns}
        data={eventsQuery.data?.items || []}
        loading={eventsQuery.isLoading}
        error={eventsQuery.isError ? extractApiError(eventsQuery.error) : null}
        onRetry={() => eventsQuery.refetch()}
        emptyTitle="No tracking events recorded yet"
        emptyDescription="Send a tracked email from the Composer to record open pixel and click redirect events here."
      />
    </div>
  );
}
