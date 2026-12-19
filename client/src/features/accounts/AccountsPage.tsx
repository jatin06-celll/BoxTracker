import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link2, Mail, Pencil, Plus, RefreshCw, Server, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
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
import {
  createSmtpAccountRequest,
  disconnectSmtpAccountRequest,
  listSmtpAccountsRequest,
  testSmtpConnectionRequest,
  updateSmtpAccountRequest,
  verifySmtpAccountRequest
} from '../../api/smtp.api';
import { Badge, type BadgeVariant, Button, Input, Modal, Table, type TableColumn } from '../../components/ui';

const STATUS_BADGE: Record<string, BadgeVariant> = {
  connected: 'success',
  error: 'danger',
  revoked: 'warning',
  disconnected: 'neutral'
};

const EMPTY_SMTP_FORM = {
  emailAddress: '',
  displayName: '',
  host: '',
  port: '465',
  secure: true,
  username: '',
  password: ''
};

export function AccountsPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [disconnectTarget, setDisconnectTarget] = useState<any>(null);

  // SMTP modal state
  const [smtpModalOpen, setSmtpModalOpen] = useState(false);
  const [editingSmtpAccount, setEditingSmtpAccount] = useState<any>(null);
  const [smtpForm, setSmtpForm] = useState(EMPTY_SMTP_FORM);
  const [smtpFormError, setSmtpFormError] = useState('');
  const [smtpTestMessage, setSmtpTestMessage] = useState('');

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

  const smtpAccountsQuery = useQuery({
    queryKey: ['smtp-accounts'],
    queryFn: listSmtpAccountsRequest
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

  const verifySmtpMutation = useMutation({
    mutationFn: verifySmtpAccountRequest,
    onSuccess: (account) => {
      setActionError('');
      setActionSuccess(`Verified SMTP connection for ${account.emailAddress}.`);
      queryClient.invalidateQueries({ queryKey: ['smtp-accounts'] });
    },
    onError: (err) => {
      setActionSuccess('');
      setActionError(extractApiError(err, 'SMTP verification failed.'));
      queryClient.invalidateQueries({ queryKey: ['smtp-accounts'] });
    }
  });

  const disconnectMutation = useMutation({
    mutationFn: ({ provider, id }: { provider: string; id: string }) =>
      provider === 'gmail' ? disconnectGmailAccountRequest(id) : disconnectSmtpAccountRequest(id),
    onSuccess: (account) => {
      setDisconnectTarget(null);
      setActionError('');
      setActionSuccess(`Disconnected ${account.emailAddress}.`);
      queryClient.invalidateQueries({ queryKey: ['gmail-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['smtp-accounts'] });
    },
    onError: (err) => {
      setDisconnectTarget(null);
      setActionError(extractApiError(err, 'Failed to disconnect account.'));
    }
  });

  const testSmtpMutation = useMutation({
    mutationFn: testSmtpConnectionRequest,
    onSuccess: (data) => {
      setSmtpFormError('');
      setSmtpTestMessage(data.message || 'SMTP connection verified.');
    },
    onError: (err) => {
      setSmtpTestMessage('');
      setSmtpFormError(extractApiError(err, 'SMTP connection test failed.'));
    }
  });

  const saveSmtpMutation = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: Record<string, unknown> }) =>
      id ? updateSmtpAccountRequest({ id, payload }) : createSmtpAccountRequest(payload),
    onSuccess: (account) => {
      setSmtpModalOpen(false);
      setEditingSmtpAccount(null);
      setSmtpForm(EMPTY_SMTP_FORM);
      setSmtpFormError('');
      setSmtpTestMessage('');
      setActionError('');
      setActionSuccess(`Saved and verified SMTP account ${account.emailAddress}.`);
      queryClient.invalidateQueries({ queryKey: ['smtp-accounts'] });
    },
    onError: (err) => {
      setSmtpFormError(extractApiError(err, 'Unable to save SMTP account.'));
    }
  });

  const openAddSmtpModal = () => {
    setEditingSmtpAccount(null);
    setSmtpForm(EMPTY_SMTP_FORM);
    setSmtpFormError('');
    setSmtpTestMessage('');
    setSmtpModalOpen(true);
  };

  const openEditSmtpModal = (account: any) => {
    setEditingSmtpAccount(account);
    setSmtpForm({
      emailAddress: account.emailAddress,
      displayName: account.displayName || '',
      host: account.smtpConfig?.host || '',
      port: String(account.smtpConfig?.port || 465),
      secure: account.smtpConfig?.secure ?? true,
      username: account.smtpConfig?.username || '',
      password: ''
    });
    setSmtpFormError('');
    setSmtpTestMessage('');
    setSmtpModalOpen(true);
  };

  const handleSmtpSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSmtpFormError('');
    const basePayload = {
      displayName: smtpForm.displayName.trim(),
      host: smtpForm.host.trim(),
      port: Number(smtpForm.port),
      secure: Boolean(smtpForm.secure),
      username: smtpForm.username.trim(),
      ...(smtpForm.password ? { password: smtpForm.password } : {})
    };

    if (editingSmtpAccount) {
      saveSmtpMutation.mutate({ id: editingSmtpAccount.id, payload: basePayload });
    } else {
      saveSmtpMutation.mutate({
        payload: {
          emailAddress: smtpForm.emailAddress.trim(),
          ...basePayload
        }
      });
    }
  };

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

  const smtpColumns: TableColumn<any>[] = [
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
      key: 'host',
      header: 'SMTP Server',
      render: (row) =>
        row.smtpConfig ? (
          <span className="font-mono text-[11px] text-ink-secondary">
            {row.smtpConfig.host}:{row.smtpConfig.port} ({row.smtpConfig.secure ? 'TLS' : 'STARTTLS'})
          </span>
        ) : (
          '—'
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
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            disabled={row.status === 'disconnected' || verifySmtpMutation.isPending}
            onClick={() => verifySmtpMutation.mutate(row.id)}
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Verify
          </Button>
          <Button size="sm" variant="ghost" onClick={() => openEditSmtpModal(row)}>
            <Pencil className="h-3 w-3" aria-hidden="true" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={row.status === 'disconnected'}
            onClick={() => setDisconnectTarget({ ...row, provider: 'smtp' })}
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
            Authorize Gmail via Google OAuth 2.0 or configure encrypted custom SMTP senders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={openAddSmtpModal}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add SMTP
          </Button>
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

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Server className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink">Custom SMTP Accounts</h2>
          <Badge variant="neutral">Encrypted at rest</Badge>
        </div>

        <Table
          columns={smtpColumns}
          data={smtpAccountsQuery.data || []}
          loading={smtpAccountsQuery.isLoading}
          error={smtpAccountsQuery.isError ? extractApiError(smtpAccountsQuery.error) : null}
          onRetry={() => smtpAccountsQuery.refetch()}
          emptyTitle="No custom SMTP accounts configured"
          emptyDescription="Add an SMTP server with an app-specific password. Credentials are verified before saving and encrypted with AES-256-GCM."
          emptyAction={
            <Button size="sm" variant="secondary" onClick={openAddSmtpModal}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add SMTP Account
            </Button>
          }
        />
      </section>

      {/* Add / Edit SMTP Modal */}
      <Modal
        open={smtpModalOpen}
        onClose={() => setSmtpModalOpen(false)}
        title={editingSmtpAccount ? 'Edit SMTP Account' : 'Add Custom SMTP Account'}
        description="BoxTracker verifies the connection and encrypts your SMTP password with AES-256-GCM."
      >
        <form onSubmit={handleSmtpSubmit} className="space-y-3.5">
          {smtpFormError && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {smtpFormError}
            </div>
          )}

          {smtpTestMessage && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {smtpTestMessage}
            </div>
          )}

          {!editingSmtpAccount && (
            <Input
              label="Sender email address"
              type="email"
              required
              placeholder="outreach@yourdomain.com"
              value={smtpForm.emailAddress}
              onChange={(e) => setSmtpForm((f) => ({ ...f, emailAddress: e.target.value }))}
            />
          )}

          <Input
            label="Display name (optional)"
            placeholder="Alex from Acme"
            value={smtpForm.displayName}
            onChange={(e) => setSmtpForm((f) => ({ ...f, displayName: e.target.value }))}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Input
                label="SMTP Host"
                required
                placeholder="smtp.example.com"
                value={smtpForm.host}
                onChange={(e) => setSmtpForm((f) => ({ ...f, host: e.target.value }))}
              />
            </div>
            <Input
              label="Port"
              type="number"
              required
              min={1}
              max={65535}
              value={smtpForm.port}
              onChange={(e) => setSmtpForm((f) => ({ ...f, port: e.target.value }))}
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-ink-secondary">
            <input
              type="checkbox"
              checked={smtpForm.secure}
              onChange={(e) => setSmtpForm((f) => ({ ...f, secure: e.target.checked }))}
              className="h-3.5 w-3.5 rounded border-border text-accent focus:ring-accent"
            />
            Use implicit TLS/SSL (recommended for port 465; uncheck for STARTTLS on port 587)
          </label>

          <Input
            label="SMTP Username"
            required
            placeholder="username or email"
            value={smtpForm.username}
            onChange={(e) => setSmtpForm((f) => ({ ...f, username: e.target.value }))}
          />

          <Input
            label={editingSmtpAccount ? 'New Password (leave blank to keep existing)' : 'SMTP Password / App Password'}
            type="password"
            required={!editingSmtpAccount}
            placeholder="••••••••••••"
            value={smtpForm.password}
            onChange={(e) => setSmtpForm((f) => ({ ...f, password: e.target.value }))}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={testSmtpMutation.isPending}
              disabled={!smtpForm.host || !smtpForm.username || !smtpForm.password}
              onClick={() => {
                setSmtpFormError('');
                setSmtpTestMessage('');
                testSmtpMutation.mutate({
                  host: smtpForm.host.trim(),
                  port: Number(smtpForm.port),
                  secure: Boolean(smtpForm.secure),
                  username: smtpForm.username.trim(),
                  password: smtpForm.password
                });
              }}
            >
              Test Connection
            </Button>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setSmtpModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={saveSmtpMutation.isPending}>
                {editingSmtpAccount ? 'Save & Verify' : 'Connect & Verify'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Disconnect Confirmation Modal */}
      <Modal
        open={Boolean(disconnectTarget)}
        onClose={() => setDisconnectTarget(null)}
        title={`Disconnect ${disconnectTarget?.provider === 'gmail' ? 'Gmail' : 'SMTP'} account?`}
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
                  provider: disconnectTarget.provider,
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
