import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link2, Mail, Plus, Send, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { extractApiError } from '../../api/client';
import {
  getEmailDetailRequest,
  listEmailsRequest,
  listSendersRequest,
  sendEmailRequest
} from '../../api/emails.api';
import { Badge, type BadgeVariant, Button, EmptyState, Input, LoadingState, Modal, Table, type TableColumn } from '../../components/ui';
import type { ConnectedAccount, EmailItem } from '../../types/api';
import { formatDateTime } from '../../utils/dateFormat';
import { useAuth } from '../auth/AuthContext';

const STATUS_BADGE: Record<string, BadgeVariant> = {
  sent: 'success',
  partial_failure: 'warning',
  failed: 'danger',
  queued: 'blue',
  draft: 'neutral'
};

function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `bt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ComposePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const incomingDraft = location.state?.draft;
  const defaultTracking = user?.preferences?.defaultTrackingEnabled ?? true;

  const [connectedAccountId, setConnectedAccountId] = useState('');
  const [recipientInput, setRecipientInput] = useState('');
  const [recipients, setRecipients] = useState<Array<{ email: string }>>([]);
  const [subject, setSubject] = useState(incomingDraft?.subject || '');
  const [bodyText, setBodyText] = useState(incomingDraft?.bodyText || '');
  const [openTrackingEnabled, setOpenTrackingEnabled] = useState(defaultTracking);
  const [linkTrackingEnabled, setLinkTrackingEnabled] = useState(defaultTracking);
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateIdempotencyKey());
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);

  const sendersQuery = useQuery({
    queryKey: ['email-senders'],
    queryFn: listSendersRequest
  });

  const historyQuery = useQuery({
    queryKey: ['email-history'],
    queryFn: () => listEmailsRequest({ page: 1, limit: 15 })
  });

  const detailQuery = useQuery({
    queryKey: ['email-detail', selectedEmailId],
    queryFn: () => getEmailDetailRequest(selectedEmailId!),
    enabled: Boolean(selectedEmailId)
  });

  useEffect(() => {
    if (!connectedAccountId && sendersQuery.data?.length) {
      setConnectedAccountId(sendersQuery.data[0].id);
    }
  }, [connectedAccountId, sendersQuery.data]);

  const sendMutation = useMutation({
    mutationFn: ({ payload, key }: { payload: Record<string, unknown>; key?: string }) =>
      sendEmailRequest(payload, key),
    onSuccess: (result) => {
      setFormError('');
      const statusText =
        result.email.status === 'sent'
          ? 'Email sent successfully.'
          : result.email.status === 'partial_failure'
            ? 'Email partially delivered — check recipient details.'
            : 'Email delivery failed — check recipient details.';
      setFormSuccess(statusText);
      setRecipients([]);
      setSubject('');
      setBodyText('');
      setIdempotencyKey(generateIdempotencyKey());
      queryClient.invalidateQueries({ queryKey: ['email-history'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-recent-emails'] });
      queryClient.invalidateQueries({ queryKey: ['analytics-overview'] });
    },
    onError: (err) => {
      setFormSuccess('');
      setFormError(extractApiError(err, 'Unable to send email.'));
    }
  });

  const addRecipient = (rawValue: string) => {
    const email = rawValue.trim().replace(/,$/, '').toLowerCase();
    if (!email) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError(`Invalid recipient email: ${email}`);
      return;
    }
    if (!recipients.some((r) => r.email === email)) {
      setRecipients((prev) => [...prev, { email }]);
    }
    setFormError('');
    setRecipientInput('');
  };

  const removeRecipient = (email: string) => {
    setRecipients((prev) => prev.filter((r) => r.email !== email));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    let finalRecipients = recipients;
    if (recipientInput.trim()) {
      const pending = recipientInput.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pending)) {
        setFormError(`Invalid recipient email: ${pending}`);
        return;
      }
      if (!recipients.some((r) => r.email === pending)) {
        finalRecipients = [...recipients, { email: pending }];
        setRecipients(finalRecipients);
        setRecipientInput('');
      }
    }

    if (!connectedAccountId) {
      setFormError('Select a connected sender account.');
      return;
    }
    if (!finalRecipients.length) {
      setFormError('Add at least one recipient.');
      return;
    }
    if (!subject.trim()) {
      setFormError('Subject is required.');
      return;
    }
    if (!bodyText.trim()) {
      setFormError('Email body is required.');
      return;
    }

    const linkifyLine = (line: string) => {
      const escaped = line
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return escaped.replace(/(https?:\/\/[^\s<>"']+)/gi, (rawUrl) => {
        const cleanUrl = rawUrl.replace(/[.,!?;:)\]]+$/, '');
        const trailing = rawUrl.slice(cleanUrl.length);
        return `<a href="${cleanUrl}">${cleanUrl}</a>${trailing}`;
      });
    };

    const htmlBody = bodyText
      .split('\n')
      .map((line: string) => `<p>${linkifyLine(line) || '<br/>'}</p>`)
      .join('');

    sendMutation.mutate({
      payload: {
        connectedAccountId,
        recipients: finalRecipients,
        subject: subject.trim(),
        bodyHtml: htmlBody,
        bodyText,
        trackingEnabled: openTrackingEnabled || linkTrackingEnabled,
        openTrackingEnabled,
        linkTrackingEnabled
      },
      key: idempotencyKey
    });
  };

  const historyColumns: TableColumn<EmailItem>[] = [
    {
      key: 'subject',
      header: 'Subject',
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedEmailId(row.id)}
          className="text-left font-medium text-ink hover:text-accent"
        >
          {row.subject}
        </button>
      )
    },
    {
      key: 'recipients',
      header: 'Recipients',
      render: (row) => (
        <span>
          {row.recipientSummary?.sentCount ?? 0}/{row.recipientSummary?.totalRecipients ?? 0} delivered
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
      header: 'Date',
      render: (row) => formatDateTime(row.createdAt)
    }
  ];

  const senders: ConnectedAccount[] = sendersQuery.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight text-ink">Email Composer</h1>
        <p className="mt-0.5 text-xs text-ink-muted">
          Send tracked emails through your connected Gmail accounts.
        </p>
      </div>

      {sendersQuery.isLoading ? (
        <LoadingState label="Loading sender accounts..." />
      ) : !senders.length ? (
        <EmptyState
          icon={Link2}
          title="No connected sender accounts"
          description="Connect a Gmail account before composing and sending emails."
          action={
            <Button size="sm" variant="primary" onClick={() => navigate('/accounts')}>
              Connect an account
            </Button>
          }
        />
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-lg border border-border bg-surface p-5"
        >
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {formError}
            </div>
          )}

          {formSuccess && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {formSuccess}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="sender-select" className="block text-xs font-medium text-ink">
              From
            </label>
            <select
              id="sender-select"
              value={connectedAccountId}
              onChange={(e) => setConnectedAccountId(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            >
              {senders.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.emailAddress} ({acc.provider.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="recipient-input" className="block text-xs font-medium text-ink">
              To (Recipients)
            </label>
            {recipients.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pb-1">
                {recipients.map((r) => (
                  <span
                    key={r.email}
                    className="inline-flex items-center gap-1 rounded border border-border bg-canvas px-2 py-0.5 text-xs text-ink"
                  >
                    {r.email}
                    <button
                      type="button"
                      aria-label={`Remove ${r.email}`}
                      onClick={() => removeRecipient(r.email)}
                      className="text-ink-muted hover:text-ink"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                id="recipient-input"
                type="email"
                placeholder="recipient@company.com"
                value={recipientInput}
                onChange={(e) => setRecipientInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    addRecipient(recipientInput);
                  }
                }}
                className="h-9 flex-1 rounded-md border border-border bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => addRecipient(recipientInput)}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </Button>
            </div>
          </div>

          <Input
            label="Subject"
            placeholder="Quick follow-up on our conversation"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />

          <div className="space-y-1.5">
            <label htmlFor="email-body" className="block text-xs font-medium text-ink">
              Message
            </label>
            <textarea
              id="email-body"
              rows={7}
              placeholder="Write your email..."
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              className="w-full rounded-md border border-border bg-surface p-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-xs text-ink-secondary">
                <input
                  type="checkbox"
                  checked={openTrackingEnabled}
                  onChange={(e) => setOpenTrackingEnabled(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border text-accent focus:ring-accent"
                />
                Track email opens
              </label>

              <label className="flex items-center gap-2 text-xs text-ink-secondary">
                <input
                  type="checkbox"
                  checked={linkTrackingEnabled}
                  onChange={(e) => setLinkTrackingEnabled(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border text-accent focus:ring-accent"
                />
                Track link clicks
              </label>
            </div>

            <Button type="submit" variant="primary" size="md" loading={sendMutation.isPending}>
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Send Email
            </Button>
          </div>
        </form>
      )}

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink">Sent Email History</h2>
        </div>

        <Table
          columns={historyColumns}
          data={historyQuery.data?.items || []}
          loading={historyQuery.isLoading}
          error={historyQuery.isError ? extractApiError(historyQuery.error) : null}
          onRetry={() => historyQuery.refetch()}
          emptyTitle="No emails sent yet"
          emptyDescription="Emails you send via Gmail will appear here with per-recipient delivery status."
        />
      </section>

      <Modal
        open={Boolean(selectedEmailId)}
        onClose={() => setSelectedEmailId(null)}
        title={detailQuery.data?.email?.subject || 'Email Delivery Details'}
        description={
          detailQuery.data?.email
            ? `${detailQuery.data.email.provider.toUpperCase()} • ${detailQuery.data.email.status}`
            : ''
        }
        footer={
          <Button variant="secondary" size="sm" onClick={() => setSelectedEmailId(null)}>
            Close
          </Button>
        }
      >
        {detailQuery.isLoading ? (
          <LoadingState label="Loading delivery details..." />
        ) : detailQuery.isError ? (
          <p className="text-xs text-red-600">{extractApiError(detailQuery.error)}</p>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-ink">Recipients</p>
              <div className="divide-y divide-border-subtle rounded-md border border-border">
                {(detailQuery.data?.recipients || []).map((r: any) => (
                  <div key={r.id} className="flex items-center justify-between px-3 py-2 text-xs">
                    <div>
                      <p className="font-medium text-ink">{r.recipientEmail}</p>
                      {r.deliveryError && (
                        <p className="text-[11px] text-red-600">{r.deliveryError}</p>
                      )}
                    </div>
                    <Badge variant={r.deliveryStatus === 'sent' ? 'success' : 'danger'}>
                      {r.deliveryStatus}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
