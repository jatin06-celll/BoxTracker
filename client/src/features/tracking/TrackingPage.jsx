import { useQuery } from '@tanstack/react-query';
import { Mail, MousePointerClick } from 'lucide-react';
import { useState } from 'react';
import { extractApiError } from '../../api/client';
import { listEmailsRequest } from '../../api/emails.api';
import { Badge, Table } from '../../components/ui';
import { formatDateTime, formatRelativeSent } from '../../utils/dateFormat';

export function TrackingPage() {
  const [search, setSearch] = useState('');

  const emailsQuery = useQuery({
    queryKey: ['tracked-emails-list', search],
    queryFn: () =>
      listEmailsRequest({
        page: 1,
        limit: 30,
        search: search.trim() || undefined
      })
  });

  const columns = [
    {
      key: 'subject',
      header: 'Email / Recipient',
      render: (row) => (
        <div>
          <div className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
            <span className="font-medium text-ink">{row.subject || 'Untitled Email'}</span>
            {row.isDemo && <Badge variant="warning">DEMO</Badge>}
          </div>
          <p className="mt-0.5 pl-5 text-[11px] text-ink-muted">
            {(row.recipientSummary?.recipientEmails || []).join(', ') || '—'}
          </p>
        </div>
      )
    },
    {
      key: 'openStatus',
      header: 'Status',
      render: (row) => {
        const openCount = row.trackingSummary?.openCount ?? 0;
        if (openCount > 0) {
          return (
            <Badge variant="success" className="rounded-full px-2.5 py-0.5">
              Opened {openCount}x
            </Badge>
          );
        }
        return (
          <Badge variant="neutral" className="rounded-full px-2.5 py-0.5">
            Unopened
          </Badge>
        );
      }
    },
    {
      key: 'clicks',
      header: 'Clicks',
      render: (row) => {
        const clickCount = row.trackingSummary?.clickCount ?? 0;
        return (
          <span className="inline-flex items-center gap-1 text-xs text-ink-secondary">
            <MousePointerClick className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            {clickCount > 0 ? `${clickCount}x` : '—'}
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-ink">Tracked Emails</h1>
          <p className="mt-0.5 text-xs text-ink-muted">
            Track delivery, open counts, and link clicks across your sent emails.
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
    </div>
  );
}
