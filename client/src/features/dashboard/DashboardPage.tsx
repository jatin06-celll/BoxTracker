import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Database,
  Eye,
  Link2,
  Mail,
  MousePointerClick,
  PenSquare,
  Trash2
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import {
  clearDemoDataRequest,
  getDemoStatusRequest,
  seedDemoDataRequest
} from '../../api/demo.api';
import { listEmailsRequest } from '../../api/emails.api';
import { listTrackingEventsRequest } from '../../api/tracking.api';
import { Badge, type BadgeVariant, Button, EmptyState, ErrorState, LoadingState, Modal, Table, type TableColumn } from '../../components/ui';
import type { ClickReportRow, EmailItem, RecipientEngagementRow, TrackingEventItem } from '../../types/api';
import { formatDateTime, formatRelativeSent } from '../../utils/dateFormat';
import { useAuth } from '../auth/AuthContext';

const STATUS_BADGE: Record<string, BadgeVariant> = {
  sent: 'success',
  partial_failure: 'warning',
  failed: 'danger',
  queued: 'blue',
  draft: 'neutral'
};

const RANGE_OPTIONS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'all', label: 'All time' }
];

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [range, setRange] = useState('30d');
  const [selectedRecipient, setSelectedRecipient] = useState<string | null>(null);

  const gmailStatus = searchParams.get('gmail');
  const gmailEmail = searchParams.get('email');
  const gmailReason = searchParams.get('reason');

  const overviewQuery = useQuery({
    queryKey: ['analytics-overview', range],
    queryFn: () => getAnalyticsOverviewRequest({ range }),
    refetchInterval: 15000
  });

  const emailsQuery = useQuery({
    queryKey: ['dashboard-recent-emails'],
    queryFn: () => listEmailsRequest({ page: 1, limit: 8 }),
    refetchInterval: 15000
  });

  const recentActivityQuery = useQuery({
    queryKey: ['dashboard-recent-activity'],
    queryFn: () => listTrackingEventsRequest({ page: 1, limit: 8 }),
    refetchInterval: 15000
  });

  const clicksQuery = useQuery({
    queryKey: ['analytics-clicks', range],
    queryFn: () => getClickReportRequest({ range }),
    refetchInterval: 15000
  });

  const recipientsQuery = useQuery({
    queryKey: ['analytics-recipients', range],
    queryFn: () => getRecipientEngagementRequest({ range }),
    refetchInterval: 15000
  });

  const timelineQuery = useQuery({
    queryKey: ['recipient-timeline', selectedRecipient],
    queryFn: () => getRecipientTimelineRequest(selectedRecipient!),
    enabled: Boolean(selectedRecipient)
  });

  const demoStatusQuery = useQuery({
    queryKey: ['demo-status'],
    queryFn: getDemoStatusRequest
  });

  const invalidateDashboard = () => {
    queryClient.invalidateQueries({ queryKey: ['demo-status'] });
    queryClient.invalidateQueries({ queryKey: ['analytics-overview'] });
    queryClient.invalidateQueries({ queryKey: ['analytics-clicks'] });
    queryClient.invalidateQueries({ queryKey: ['analytics-recipients'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-recent-emails'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-recent-activity'] });
    queryClient.invalidateQueries({ queryKey: ['tracked-emails-list'] });
    queryClient.invalidateQueries({ queryKey: ['email-history'] });
    queryClient.invalidateQueries({ queryKey: ['tracking-events'] });
    queryClient.invalidateQueries({ queryKey: ['smtp-accounts'] });
  };

  const seedMutation = useMutation({
    mutationFn: seedDemoDataRequest,
    onSuccess: invalidateDashboard
  });

  const clearMutation = useMutation({
    mutationFn: clearDemoDataRequest,
    onSuccess: invalidateDashboard
  });

  const metrics = overviewQuery.data?.metrics;
  const timeSeries = overviewQuery.data?.timeSeries || [];
  const hasDemoData = Boolean(demoStatusQuery.data?.hasDemoData);

  const metricCards = [
    {
      label: `Emails Sent (${range === 'all' ? 'All' : range})`,
      value: overviewQuery.isLoading ? '—' : String(metrics?.totalEmailsSent ?? 0),
      note: `${metrics?.totalEmailsSent ?? 0} sent • ${metrics?.uniqueRecipientsOpened ?? metrics?.uniqueRecipientsOpenedLikelyHuman ?? 0} opened`,
      icon: Mail
    },
    {
      label: `Opens (${range === 'all' ? 'All' : range})`,
      value: overviewQuery.isLoading ? '—' : String(metrics?.recordedOpenEvents ?? 0),
      note: `${metrics?.uniqueRecipientsOpened ?? metrics?.uniqueRecipientsOpenedLikelyHuman ?? 0} opened of ${metrics?.totalDeliveredRecipients ?? 0} sent (${metrics?.likelyHumanOpenEvents ?? 0} direct, ${metrics?.proxyOrBotOpenEvents ?? 0} proxy/bot)`,
      icon: Eye
    },
    {
      label: `Clicks (${range === 'all' ? 'All' : range})`,
      value: overviewQuery.isLoading ? '—' : String(metrics?.recordedClickEvents ?? 0),
      note: `${metrics?.uniqueRecipientsClicked ?? 0} clicked (${metrics?.likelyHumanClickEvents ?? 0} direct)`,
      icon: MousePointerClick
    },
    {
      label: 'Connected Accounts',
      value: overviewQuery.isLoading ? '—' : String(metrics?.connectedAccountsCount ?? 0),
      note: 'Active Gmail & SMTP senders',
      icon: Link2
    }
  ];

  const recentEmailColumns: TableColumn<EmailItem>[] = [
    {
      key: 'subject',
      header: 'Subject',
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-ink">{row.subject}</span>
          {row.isDemo && <Badge variant="warning">DEMO</Badge>}
        </div>
      )
    },
    {
      key: 'recipients',
      header: 'Delivered',
      render: (row) => (
        <span>
          {row.recipientSummary?.sentCount ?? 0}/{row.recipientSummary?.totalRecipients ?? 0}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={STATUS_BADGE[row.status] || 'neutral'}>{row.status}</Badge>
    },
    {
      key: 'createdAt',
      header: 'Sent',
      render: (row) => formatDateTime(row.createdAt)
    }
  ];

  const recentActivityColumns: TableColumn<TrackingEventItem>[] = [
    {
      key: 'eventType',
      header: 'Activity',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 font-medium capitalize text-ink">
          {row.eventType === 'click' ? (
            <MousePointerClick className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          ) : (
            <Eye className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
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
      key: 'occurredAt',
      header: 'When',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{formatRelativeSent(row.occurredAt)}</p>
          <p className="text-[11px] text-ink-muted">{formatDateTime(row.occurredAt)}</p>
        </div>
      )
    }
  ];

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
      {gmailStatus === 'connected' && (
        <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
          <span>
            Gmail account <strong>{gmailEmail || ''}</strong> connected successfully.
          </span>
          <button
            type="button"
            onClick={() => setSearchParams({}, { replace: true })}
            className="font-medium underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}
      {gmailStatus === 'error' && (
        <div className="flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
          <span>Gmail connection failed ({gmailReason || 'OAUTH_FAILED'}). Please try again.</span>
          <button
            type="button"
            onClick={() => setSearchParams({}, { replace: true })}
            className="font-medium underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-ink">
              Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            </h1>
            {hasDemoData && <Badge variant="warning">Demo Data Active</Badge>}
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Live overview of your email deliveries, recent activity, recipient engagement, and analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          {hasDemoData ? (
            <Button
              variant="secondary"
              size="sm"
              loading={clearMutation.isPending}
              onClick={() => clearMutation.mutate()}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Demo Data
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              loading={seedMutation.isPending}
              onClick={() => seedMutation.mutate()}
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Load Demo Data
            </Button>
          )}
          <Button variant="primary" size="sm" onClick={() => navigate('/compose')}>
            <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
            New Email
          </Button>
        </div>
      </div>

      {(seedMutation.isError || clearMutation.isError) && (
        <ErrorState
          title="Demo data update failed"
          message={extractApiError(seedMutation.error || clearMutation.error)}
        />
      )}

      {overviewQuery.isError ? (
        <ErrorState
          title="Unable to load dashboard metrics"
          message={extractApiError(overviewQuery.error)}
          onRetry={() => overviewQuery.refetch()}
        />
      ) : (
        <section aria-label="Workspace metrics" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {metricCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-lg border border-border bg-surface p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-muted">{card.label}</span>
                  <Icon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">
                  {card.value}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted">{card.note}</p>
              </div>
            );
          })}
        </section>
      )}

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Recent Activity</h2>
          <p className="text-xs text-ink-muted">
            Latest open pixel and link click events across your tracked emails.
          </p>
        </div>
        <Table
          columns={recentActivityColumns}
          data={recentActivityQuery.data?.items || []}
          loading={recentActivityQuery.isLoading}
          error={recentActivityQuery.isError ? extractApiError(recentActivityQuery.error) : null}
          onRetry={() => recentActivityQuery.refetch()}
          emptyTitle="No recent activity yet"
          emptyDescription="Opens and link clicks will appear here as recipients interact with your emails."
        />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Recent Tracked Emails</h2>
          <p className="text-xs text-ink-muted">
            Latest emails sent from your connected Gmail and custom SMTP accounts.
          </p>
        </div>
        <Table
          columns={recentEmailColumns}
          data={emailsQuery.data?.items || []}
          loading={emailsQuery.isLoading}
          error={emailsQuery.isError ? extractApiError(emailsQuery.error) : null}
          onRetry={() => emailsQuery.refetch()}
          emptyTitle="No tracked emails sent yet"
          emptyDescription="Connect Gmail or SMTP in Settings and send your first email, or click Load Demo Data."
        />
      </section>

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

      <section className="rounded-lg border border-border bg-surface p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink">Engagement Over Time</h2>
            <p className="text-xs text-ink-muted">
              Daily emails sent, recorded opens, and recorded clicks.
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
                  dataKey="recordedOpens"
                  name="Opens"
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
