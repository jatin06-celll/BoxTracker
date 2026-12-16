import { useQuery } from '@tanstack/react-query';
import { Activity, BarChart3, Mail, MousePointerClick, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime } from '../../utils/dateFormat';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  getAnalyticsOverviewRequest,
  getClickReportRequest,
  getRecipientEngagementRequest,
  getRecipientTimelineRequest
} from '../../api/analytics.api';
import { extractApiError } from '../../api/client';
import { Badge, Button, EmptyState, ErrorState, LoadingState, Modal, Table, type TableColumn } from '../../components/ui';
import type { ClickReportRow, RecipientEngagementRow } from '../../types/api';

const RANGE_OPTIONS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'all', label: 'All time' }
];

export function AnalyticsPage() {
  const [range, setRange] = useState('30d');
  const [selectedRecipient, setSelectedRecipient] = useState<string | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['analytics-overview', range],
    queryFn: () => getAnalyticsOverviewRequest({ range })
  });

  const clicksQuery = useQuery({
    queryKey: ['analytics-clicks', range],
    queryFn: () => getClickReportRequest({ range })
  });

  const recipientsQuery = useQuery({
    queryKey: ['analytics-recipients', range],
    queryFn: () => getRecipientEngagementRequest({ range })
  });

  const timelineQuery = useQuery({
    queryKey: ['recipient-timeline', selectedRecipient],
    queryFn: () => getRecipientTimelineRequest(selectedRecipient!),
    enabled: Boolean(selectedRecipient)
  });

  const metrics = overviewQuery.data?.metrics;
  const timeSeries = overviewQuery.data?.timeSeries || [];

  const clickColumns: TableColumn<ClickReportRow>[] = [
    {
      key: 'destinationUrl',
      header: 'Destination URL',
      render: (row) => (
        <span className="block max-w-xs truncate font-mono text-[11px] text-ink">
          {row.destinationUrl}
        </span>
      )
    },
    { key: 'totalClicks', header: 'Recorded Clicks' },
    { key: 'likelyHumanClicks', header: 'Likely Human' },
    { key: 'botOrProxyClicks', header: 'Bot / Proxy' },
    { key: 'uniqueRecipients', header: 'Unique Recipients' }
  ];

  const recipientColumns: TableColumn<RecipientEngagementRow>[] = [
    {
      key: 'recipientEmail',
      header: 'Recipient',
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedRecipient(row.recipientEmail)}
          className="font-medium text-ink hover:text-accent"
        >
          {row.recipientEmail}
        </button>
      )
    },
    { key: 'emailsReceived', header: 'Emails Sent' },
    { key: 'recordedOpens', header: 'Recorded Opens' },
    { key: 'likelyHumanOpens', header: 'Likely Human Opens' },
    { key: 'recordedClicks', header: 'Recorded Clicks' },
    {
      key: 'lastActivityAt',
      header: 'Last Activity',
      render: (row) => formatDateTime(row.lastActivityAt)
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-ink">Analytics</h1>
          <p className="mt-0.5 text-xs text-ink-muted">
            Real engagement metrics computed from recorded deliveries, opens, and clicks.
          </p>
        </div>

        <select
          aria-label="Date range filter"
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="h-8 rounded-md border border-border bg-surface px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
        >
          {RANGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {overviewQuery.isLoading ? (
        <LoadingState label="Computing analytics..." />
      ) : overviewQuery.isError ? (
        <ErrorState
          message={extractApiError(overviewQuery.error)}
          onRetry={() => overviewQuery.refetch()}
        />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">Emails Sent</span>
                <Mail className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-ink">{metrics?.totalEmailsSent ?? 0}</p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {metrics?.totalTrackedEmails ?? 0} tracked • {metrics?.totalDeliveredRecipients ?? 0} recipients delivered
              </p>
            </div>

            <div className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">Estimated Open Rate</span>
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {metrics?.estimatedOpenRate ?? 0}%
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {metrics?.likelyHumanOpenEvents ?? 0} likely human opens ({metrics?.recordedOpenEvents ?? 0} total recorded)
              </p>
            </div>

            <div className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">Click-Through Rate</span>
                <MousePointerClick className="h-4 w-4 text-accent" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {metrics?.clickThroughRate ?? 0}%
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {metrics?.recordedClickEvents ?? 0} recorded clicks ({metrics?.likelyHumanClickEvents ?? 0} likely human)
              </p>
            </div>

            <div className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">Bot / Proxy Filtered</span>
                <Activity className="h-4 w-4 text-amber-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {metrics?.proxyOrBotOpenEvents ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                Excluded from Estimated Open Rate
              </p>
            </div>
          </section>

          <section className="rounded-lg border border-border bg-surface p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink">Engagement Over Time</h2>
                <p className="text-xs text-ink-muted">
                  Daily emails sent, likely human opens, and recorded clicks.
                </p>
              </div>
            </div>

            {!timeSeries.length ? (
              <EmptyState
                icon={BarChart3}
                title="No activity in this date range"
                description="Send tracked emails to see daily engagement trends."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timeSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="emailsSent"
                      name="Emails Sent"
                      stroke="#4263EB"
                      fill="#EDF2FF"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="likelyHumanOpens"
                      name="Likely Human Opens"
                      stroke="#10B981"
                      fill="#D1FAE5"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="recordedClicks"
                      name="Recorded Clicks"
                      stroke="#F59E0B"
                      fill="#FEF3C7"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-ink">Click Report by Destination</h2>
        <Table
          columns={clickColumns}
          data={clicksQuery.data || []}
          loading={clicksQuery.isLoading}
          error={clicksQuery.isError ? extractApiError(clicksQuery.error) : null}
          onRetry={() => clicksQuery.refetch()}
          keyExtractor={(row) => row.destinationUrl}
          emptyTitle="No link clicks recorded"
          emptyDescription="Clicks on tracked links will be aggregated here by destination URL."
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-ink">Recipient Engagement</h2>
        <Table
          columns={recipientColumns}
          data={recipientsQuery.data || []}
          loading={recipientsQuery.isLoading}
          error={recipientsQuery.isError ? extractApiError(recipientsQuery.error) : null}
          onRetry={() => recipientsQuery.refetch()}
          keyExtractor={(row) => row.recipientEmail}
          emptyTitle="No recipient activity yet"
          emptyDescription="Click any recipient email once emails are sent to inspect their engagement timeline."
        />
      </section>

      <Modal
        open={Boolean(selectedRecipient)}
        onClose={() => setSelectedRecipient(null)}
        title={`Recipient Timeline: ${selectedRecipient || ''}`}
        description="Chronological deliveries, open pixel hits, and link clicks"
        footer={
          <Button variant="secondary" size="sm" onClick={() => setSelectedRecipient(null)}>
            Close
          </Button>
        }
      >
        {timelineQuery.isLoading ? (
          <LoadingState label="Loading recipient timeline..." />
        ) : timelineQuery.isError ? (
          <p className="text-xs text-red-600">{extractApiError(timelineQuery.error)}</p>
        ) : !(timelineQuery.data?.timeline || []).length ? (
          <p className="text-xs text-ink-muted">No timeline events found.</p>
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {timelineQuery.data.timeline.map((item: any) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-md border border-border p-2.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        item.type === 'click'
                          ? 'blue'
                          : item.type === 'open'
                            ? 'success'
                            : 'neutral'
                      }
                    >
                      {item.type}
                    </Badge>
                    <span className="font-medium text-ink">{item.emailSubject}</span>
                  </div>
                  {item.classification && (
                    <p className="mt-1 text-[11px] text-ink-muted">
                      Signal: {item.classification}
                      {item.classificationReason ? ` — ${item.classificationReason}` : ''}
                    </p>
                  )}
                  {item.destinationUrl && (
                    <p className="mt-0.5 truncate font-mono text-[11px] text-ink-secondary">
                      {item.destinationUrl}
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-[11px] text-ink-muted">
                  {formatDateTime(item.occurredAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
