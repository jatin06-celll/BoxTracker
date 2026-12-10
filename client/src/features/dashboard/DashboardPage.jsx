import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Database, Link2, Mail, MousePointerClick, PenSquare, Trash2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getAnalyticsOverviewRequest } from '../../api/analytics.api';
import { extractApiError } from '../../api/client';
import {
  clearDemoDataRequest,
  getDemoStatusRequest,
  seedDemoDataRequest
} from '../../api/demo.api';
import { listEmailsRequest } from '../../api/emails.api';
import { Badge, Button, ErrorState, Table } from '../../components/ui';
import { useAuth } from '../auth/AuthContext';
import { formatDateTime } from '../../utils/dateFormat';

const STATUS_BADGE = {
  sent: 'success',
  partial_failure: 'warning',
  failed: 'danger',
  queued: 'blue',
  draft: 'neutral'
};

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const gmailStatus = searchParams.get('gmail');
  const gmailEmail = searchParams.get('email');
  const gmailReason = searchParams.get('reason');

  const overviewQuery = useQuery({
    queryKey: ['analytics-overview', '30d'],
    queryFn: () => getAnalyticsOverviewRequest({ range: '30d' })
  });

  const emailsQuery = useQuery({
    queryKey: ['dashboard-recent-emails'],
    queryFn: () => listEmailsRequest({ page: 1, limit: 8 })
  });

  const demoStatusQuery = useQuery({
    queryKey: ['demo-status'],
    queryFn: getDemoStatusRequest
  });

  const invalidateDashboard = () => {
    queryClient.invalidateQueries({ queryKey: ['demo-status'] });
    queryClient.invalidateQueries({ queryKey: ['analytics-overview'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-recent-emails'] });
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
  const hasDemoData = Boolean(demoStatusQuery.data?.hasDemoData);

  const metricCards = [
    {
      label: 'Emails Sent (30d)',
      value: overviewQuery.isLoading ? '—' : String(metrics?.totalEmailsSent ?? 0),
      note: `${metrics?.totalTrackedEmails ?? 0} tracked emails`,
      icon: Mail
    },
    {
      label: 'Opens (30d)',
      value: overviewQuery.isLoading ? '—' : String(metrics?.likelyHumanOpenEvents ?? 0),
      note: `${metrics?.estimatedOpenRate ?? 0}% of emails opened (${metrics?.recordedOpenEvents ?? 0} total hits)`,
      icon: Activity
    },
    {
      label: 'Clicks (30d)',
      value: overviewQuery.isLoading ? '—' : String(metrics?.recordedClickEvents ?? 0),
      note: `${metrics?.clickThroughRate ?? 0}% of emails clicked`,
      icon: MousePointerClick
    },
    {
      label: 'Connected Accounts',
      value: overviewQuery.isLoading ? '—' : String(metrics?.connectedAccountsCount ?? 0),
      note: 'Active Gmail & SMTP senders',
      icon: Link2
    }
  ];

  const tableColumns = [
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
      key: 'provider',
      header: 'Provider',
      render: (row) => <Badge variant="neutral">{row.provider}</Badge>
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
            Live overview of your connected senders, email deliveries, and engagement metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          <Button variant="secondary" size="sm" onClick={() => navigate('/analytics')}>
            View Analytics
          </Button>
          <Button variant="primary" size="sm" onClick={() => navigate('/compose')}>
            <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
            New Email
          </Button>
        </div>
      </div>

      {hasDemoData && (
        <div className="flex items-center justify-between rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
          <span>
            <strong>Demo Mode:</strong> Metrics below include clearly labeled <code>[DEMO]</code>{' '}
            sample records so you can explore charts, click reports, and timelines.
          </span>
        </div>
      )}

      {overviewQuery.isError ? (
        <ErrorState
          message={extractApiError(overviewQuery.error)}
          onRetry={() => overviewQuery.refetch()}
        />
      ) : (
        <section
          aria-label="Workspace metrics overview"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {metricCards.map((metric) => {
            const Icon = metric.icon;
            return (
              <div key={metric.label} className="rounded-lg border border-border bg-surface p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-muted">{metric.label}</span>
                  <Icon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">
                  {metric.value}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted">{metric.note}</p>
              </div>
            );
          })}
        </section>
      )}

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Recent Tracked Emails</h2>
          <p className="text-xs text-ink-muted">
            Latest emails sent from your connected Gmail and custom SMTP accounts.
          </p>
        </div>

        <Table
          columns={tableColumns}
          data={emailsQuery.data?.items || []}
          loading={emailsQuery.isLoading}
          error={emailsQuery.isError ? extractApiError(emailsQuery.error) : null}
          onRetry={() => emailsQuery.refetch()}
          emptyTitle="No tracked emails yet"
          emptyDescription="Connect a Gmail or SMTP account, or click Load Demo Data to explore analytics and tracking timelines."
          emptyAction={
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                loading={seedMutation.isPending}
                onClick={() => seedMutation.mutate()}
              >
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                Load Demo Data
              </Button>
              <Button variant="secondary" size="sm" onClick={() => navigate('/accounts')}>
                Connect an account
              </Button>
            </div>
          }
        />
      </section>
    </div>
  );
}
