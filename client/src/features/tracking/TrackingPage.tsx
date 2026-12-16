import { useQuery } from '@tanstack/react-query';
import { Eye, Mail, MousePointer2 } from 'lucide-react';
import { useState } from 'react';
import { extractApiError } from '../../api/client';
import { listEmailsRequest } from '../../api/emails.api';
import { getEmailTrackingSummaryRequest } from '../../api/tracking.api';
import { Badge, Button, LoadingState, Modal, Table, type TableColumn } from '../../components/ui';
import type { EmailItem, TrackingEventItem } from '../../types/api';
import { formatDateTime, formatRelativeSent } from '../../utils/dateFormat';

export function TrackingPage() {
  const [search, setSearch] = useState('');
  const [selectedEmail, setSelectedEmail] = useState<EmailItem | null>(null);

  const emailsQuery = useQuery({
    queryKey: ['tracked-emails-list', search],
    queryFn: () =>
      listEmailsRequest({
        page: 1,
        limit: 30,
        search: search.trim() || undefined
      })
  });

  const timelineQuery = useQuery({
    queryKey: ['email-activity-timeline', selectedEmail?.id],
    queryFn: () => getEmailTrackingSummaryRequest(selectedEmail!.id),
    enabled: Boolean(selectedEmail?.id)
  });

  const timelineEvents: TrackingEventItem[] = (timelineQuery.data?.events || []).filter(
    (ev: TrackingEventItem) => ev.classification !== 'bot_or_scanner'
  );

  const columns: TableColumn<EmailItem>[] = [
    {
      key: 'subject',
      header: 'Email / Recipient',
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedEmail(row)}
          className="group text-left"
        >
          <div className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
            <span className="font-medium text-ink group-hover:text-accent">
              {row.subject || 'Untitled Email'}
            </span>
            {row.isDemo && <Badge variant="warning">DEMO</Badge>}
          </div>
          <p className="mt-0.5 pl-5 text-[11px] text-ink-muted">
            {(row.recipientSummary?.recipientEmails || []).join(', ') || '—'}
          </p>
        </button>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const openCount = row.trackingSummary?.openCount ?? 0;
        const clickCount = row.trackingSummary?.clickCount ?? 0;
        if (clickCount > 0) {
          return (
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-medium text-emerald-700">
              Clicked
            </span>
          );
        }
        if (openCount > 0) {
          return (
            <span className="inline-flex items-center rounded-full border border-slate-900 bg-slate-900 px-3 py-0.5 text-xs font-medium text-white">
              Opened
            </span>
          );
        }
        return (
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-3 py-0.5 text-xs font-medium text-slate-700">
            Sent
          </span>
        );
      }
    },
    {
      key: 'engagement',
      header: 'Engagement',
      render: (row) => {
        const openCount = row.trackingSummary?.openCount ?? 0;
        const clickCount = row.trackingSummary?.clickCount ?? 0;
        return (
          <div className="inline-flex items-center gap-3 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink">
            <span className="inline-flex items-center gap-1" title="Opens">
              <Eye className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
              {openCount}
            </span>
            <span className="inline-flex items-center gap-1" title="Clicks">
              <MousePointer2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              {clickCount}
            </span>
          </div>
        );
      }
    },
    {
      key: 'lastOpenedAt',
      header: 'Last Opened',
      render: (row) => {
        const lastOpenedAt = row.trackingSummary?.lastOpenedAt;
        return (
          <span className="text-xs text-ink">
            {lastOpenedAt ? formatDateTime(lastOpenedAt) : '-'}
          </span>
        );
      }
    },
    {
      key: 'createdAt',
      header: 'Sent',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">Sent: {formatRelativeSent(row.createdAt)}</p>
          <p className="text-[11px] text-ink-muted">{formatDateTime(row.createdAt)}</p>
        </div>
      )
    }
  ];

  const recipientLabel =
    (selectedEmail?.recipientSummary?.recipientEmails || []).join(', ') || selectedEmail?.subject || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-ink">Tracked Emails</h1>
          <p className="mt-0.5 text-xs text-ink-muted">
            Click any email subject to inspect its full open and click activity timeline.
          </p>
        </div>

        <input
          type="search"
          aria-label="Search tracked emails"
          placeholder="Search by subject..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-8 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none sm:w-64"
        />
      </div>

      <Table
        columns={columns}
        data={emailsQuery.data?.items || []}
        loading={emailsQuery.isLoading}
        error={emailsQuery.isError ? extractApiError(emailsQuery.error) : null}
        onRetry={() => emailsQuery.refetch()}
        emptyTitle="No tracked emails yet"
        emptyDescription="Send a tracked email from the Composer to see open status and clicks here."
      />

      <Modal
        open={Boolean(selectedEmail)}
        onClose={() => setSelectedEmail(null)}
        title="Activity Timeline"
        description={recipientLabel}
        footer={
          <Button variant="secondary" size="sm" onClick={() => setSelectedEmail(null)}>
            Close
          </Button>
        }
      >
        {timelineQuery.isLoading ? (
          <LoadingState label="Loading activity timeline..." />
        ) : timelineQuery.isError ? (
          <p className="text-xs text-red-600">{extractApiError(timelineQuery.error)}</p>
        ) : !timelineEvents.length ? (
          <p className="py-4 text-center text-xs text-ink-muted">
            No opens or clicks recorded for this email yet.
          </p>
        ) : (
          <div className="relative max-h-80 space-y-3 overflow-y-auto pl-2 pr-1">
            <div
              className="absolute bottom-4 left-[19px] top-4 w-px bg-border"
              aria-hidden="true"
            />
            {timelineEvents.map((ev: TrackingEventItem) => {
              const isClick = ev.eventType === 'click';
              return (
                <div key={ev.id} className="relative flex items-center gap-3">
                  <div
                    className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                      isClick
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                        : 'border-blue-200 bg-blue-50 text-blue-600'
                    }`}
                  >
                    {isClick ? (
                      <MousePointer2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </div>

                  <div className="flex flex-1 items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-ink">
                          {isClick ? 'Click' : 'Open'}
                        </span>
                        <Badge
                          variant={
                            ev.classification === 'likely_human'
                              ? 'success'
                              : ev.classification === 'proxy_or_mpp'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {ev.classification === 'likely_human'
                            ? 'Direct'
                            : ev.classification === 'proxy_or_mpp'
                              ? 'Proxy / MPP'
                              : 'Unknown'}
                        </Badge>
                      </div>
                      {ev.classificationReason && (
                        <p className="mt-1 truncate text-[11px] text-ink-muted">
                          {ev.classificationReason}
                        </p>
                      )}
                      {ev.destinationUrl && (
                        <p className="mt-1 truncate font-mono text-[11px] text-ink-muted">
                          {ev.destinationUrl}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-xs text-ink-muted">
                      {formatDateTime(ev.occurredAt)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}
