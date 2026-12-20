import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link2, Mail, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { extractApiError } from '../../api/client';
import { formatDateTime } from '../../utils/dateFormat';
import {
  disconnectGmailAccountRequest,
  getGmailConfigRequest,
  getGmailConnectUrlRequest,
  listGmailAccountsRequest,
  refreshGmailAccountRequest
} from '../../api/gmail.api';
import { Badge, type BadgeVariant, Button, Modal, Table, type TableColumn } from '../../components/ui';

const STATUS_BADGE: Record<string, BadgeVariant> = {
  connected: 'success',
  error: 'danger',
  revoked: 'warning',
  disconnected: 'neutral'
};

export function AccountsPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [disconnectTarget, setDisconnectTarget] = useState<any>(null);

  const gmailCallbackStatus = searchParams.get('gmail');
  const gmailCallbackEmail = searchParams.get('email');
  const gmailCallbackReason = searchParams.get('reason');

  const configQuery = useQuery({
    queryKey: ['gmail-config'],
    queryFn: getGmailConfigRequest
  });

  const gmailAccountsQuery = useQuery({
    queryKey: ['gmail-accounts'],
    queryFn: listGmailAccountsRequest
  });

  const connectMutation = useMutation({
    mutationFn: getGmailConnectUrlRequest,
    onSuccess: ({ authUrl, launchUrl }) => {
      window.location.assign(launchUrl || authUrl);
    },
    onError: (err) => {
      setActionError(extractApiError(err, 'Unable to start Gmail OAuth flow.'));
    }
  });

  const refreshGmailMutation = useMutation({
    mutationFn: refreshGmailAccountRequest,
    onSuccess: ({ account }) => {
      setActionError('');
      setActionSuccess(`Refreshed OAuth token for ${account.emailAddress}.`);
      queryClient.invalidateQueries({ queryKey: ['gmail-accounts'] });
    },
    onError: (err) => {
      setActionSuccess('');
      setActionError(extractApiError(err, 'Failed to refresh Gmail token.'));
      queryClient.invalidateQueries({ queryKey: ['gmail-accounts'] });
    }
  });

  const disconnectMutation = useMutation({
    mutationFn: ({ id }: { id: string }) => disconnectGmailAccountRequest(id),
    onSuccess: (account) => {
      setDisconnectTarget(null);
      setActionError('');
      setActionSuccess(`Disconnected ${account.emailAddress}.`);
      queryClient.invalidateQueries({ queryKey: ['gmail-accounts'] });
    },
    onError: (err) => {
      setDisconnectTarget(null);
      setActionError(extractApiError(err, 'Failed to disconnect account.'));
    }
  });

  const isGmailConfigured = configQuery.data?.configured ?? false;

  const gmailColumns: TableColumn<any>[] = [
    {
      key: 'emailAddress',
      header: 'Account',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.emailAddress}</p>
          {row.displayName && <p className="text-[11px] text-ink-muted">{row.displayName}</p>}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={STATUS_BADGE[row.status] || 'neutral'}>{row.status}</Badge>
    },
    {
      key: 'lastVerifiedAt',
      header: 'Last Verified',
      render: (row) => formatDateTime(row.lastVerifiedAt)
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={row.status === 'disconnected' || refreshGmailMutation.isPending}
            onClick={() => refreshGmailMutation.mutate(row.id)}
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Refresh
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={row.status === 'disconnected'}
            onClick={() => setDisconnectTarget({ ...row, provider: 'gmail' })}
            className="text-red-600 hover:text-red-700"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            Disconnect
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-ink">Connected Accounts</h1>
          <p className="mt-0.5 text-xs text-ink-muted">
            Authorize Gmail via Google OAuth 2.0 to send tracked emails.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            loading={connectMutation.isPending}
            disabled={!isGmailConfigured || configQuery.isLoading}
            onClick={() => {
              setActionError('');
              setActionSuccess('');
              connectMutation.mutate();
            }}
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Connect Gmail
          </Button>
        </div>
      </div>

      {gmailCallbackStatus === 'connected' && (
        <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
          <span>
            Gmail account <strong>{gmailCallbackEmail}</strong> connected successfully.
          </span>
          <button type="button" onClick={() => setSearchParams({})} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {gmailCallbackStatus === 'error' && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
        >
          <span>Google OAuth connection failed ({gmailCallbackReason || 'OAUTH_FAILED'}).</span>
          <button type="button" onClick={() => setSearchParams({})} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {!configQuery.isLoading && !isGmailConfigured && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Google OAuth credentials are not configured on the server yet. See{' '}
          <code>docs/HUMAN_ACTION_REQUIRED.md</code> to add <code>GOOGLE_CLIENT_ID</code>,{' '}
          <code>GOOGLE_CLIENT_SECRET</code>, and <code>GOOGLE_REDIRECT_URI</code>.
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
        >
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
          {actionSuccess}
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-ink">Gmail Accounts</h2>
          <Badge variant="blue">OAuth 2.0</Badge>
        </div>

        <Table
          columns={gmailColumns}
          data={gmailAccountsQuery.data || []}
          loading={gmailAccountsQuery.isLoading}
          error={gmailAccountsQuery.isError ? extractApiError(gmailAccountsQuery.error) : null}
          onRetry={() => gmailAccountsQuery.refetch()}
          emptyTitle="No Gmail accounts connected"
          emptyDescription="Connect your Gmail account via Google OAuth 2.0. BoxTracker never asks for your Gmail password."
          emptyAction={
            isGmailConfigured ? (
              <Button size="sm" variant="secondary" onClick={() => connectMutation.mutate()}>
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                Authorize Gmail
              </Button>
            ) : null
          }
        />
      </section>

      {/* Disconnect Confirmation Modal */}
      <Modal
        open={Boolean(disconnectTarget)}
        onClose={() => setDisconnectTarget(null)}
        title="Disconnect Gmail account?"
        description={disconnectTarget?.emailAddress}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setDisconnectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={disconnectMutation.isPending}
              onClick={() =>
                disconnectMutation.mutate({
                  id: disconnectTarget.id
                })
              }
            >
              Disconnect
            </Button>
          </>
        }
      >
        <p className="text-xs leading-relaxed text-ink-secondary">
          BoxTracker will clear all encrypted credentials for{' '}
          <strong>{disconnectTarget?.emailAddress}</strong>. You can reconnect anytime.
        </p>
      </Modal>
    </div>
  );
}
