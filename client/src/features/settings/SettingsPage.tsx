import { useMutation } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { updateMeRequest } from '../../api/auth.api';
import { extractApiError } from '../../api/client';
import { Badge, Button, Input } from '../../components/ui';
import { AccountsPage } from '../accounts/AccountsPage';
import { useAuth } from '../auth/AuthContext';

export function SettingsPage() {
  const { user, setUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [defaultTrackingEnabled, setDefaultTrackingEnabled] = useState(
    user?.preferences?.defaultTrackingEnabled ?? true
  );
  const [aiConsent, setAiConsent] = useState(user?.preferences?.aiConsent ?? false);
  const [timezone, setTimezone] = useState(user?.preferences?.timezone || 'Asia/Kolkata');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const updateMutation = useMutation({
    mutationFn: updateMeRequest,
    onSuccess: (data) => {
      setUser(data.user);
      setErrorMsg('');
      setSuccessMsg('Settings saved.');
    },
    onError: (err) => {
      setSuccessMsg('');
      setErrorMsg(extractApiError(err, 'Unable to save settings.'));
    }
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    updateMutation.mutate({
      name: name.trim(),
      preferences: {
        defaultTrackingEnabled,
        aiConsent,
        timezone: timezone.trim() || 'Asia/Kolkata'
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold tracking-tight text-ink">Profile</h1>
          <Badge variant="neutral">{user?.role || 'user'}</Badge>
        </div>
        <p className="mt-0.5 text-xs text-ink-muted">
          Manage your BoxTracker profile, default tracking behavior, and AI privacy consent.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg border border-border bg-surface p-5"
      >
        {errorMsg && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {successMsg}
          </div>
        )}

        <Input label="Email address" value={user?.email || ''} disabled />

        <Input
          label="Full name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <Input
          label="Timezone"
          placeholder="Asia/Kolkata"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
        />

        <div className="space-y-2 border-t border-border pt-3">
          <label className="flex items-center gap-2 text-xs text-ink-secondary">
            <input
              type="checkbox"
              checked={defaultTrackingEnabled}
              onChange={(e) => setDefaultTrackingEnabled(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-border text-accent focus:ring-accent"
            />
            Enable open &amp; click tracking by default in Email Composer
          </label>

          <label className="flex items-center gap-2 text-xs text-ink-secondary">
            <input
              type="checkbox"
              checked={aiConsent}
              onChange={(e) => setAiConsent(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-border text-accent focus:ring-accent"
            />
            Allow sending redacted email text &amp; aggregated metrics to external AI provider
          </label>
        </div>

        <div className="flex justify-end border-t border-border pt-3">
          <Button type="submit" loading={updateMutation.isPending}>
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Changes
          </Button>
        </div>
      </form>

      <div className="border-t border-border pt-6">
        <AccountsPage />
      </div>
    </div>
  );
}
