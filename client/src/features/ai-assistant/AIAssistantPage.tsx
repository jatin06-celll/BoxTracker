import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  MessageSquareText,
  PenLine,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Wand2
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  aiAnalyticsQaRequest,
  aiFollowupRequest,
  aiRecommendationsRequest,
  aiRewriteRequest,
  aiSentimentRequest,
  aiWriteRequest,
  getAiStatusRequest,
  updateAiConsentRequest
} from '../../api/ai.api';
import { extractApiError } from '../../api/client';
import { Badge, Button, Input, LoadingState } from '../../components/ui';

const TABS = [
  { id: 'writer', label: 'Email Writer', icon: PenLine },
  { id: 'rewrite', label: 'Rewriter', icon: Wand2 },
  { id: 'followup', label: 'Follow-up', icon: RefreshCw },
  { id: 'sentiment', label: 'Sentiment', icon: MessageSquareText },
  { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 }
];

export function AIAssistantPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('writer');
  const [errorMsg, setErrorMsg] = useState('');

  // Writer state
  const [writeGoal, setWriteGoal] = useState('');
  const [writeRole, setWriteRole] = useState('');
  const [writeTone, setWriteTone] = useState('professional');
  const [writePoints, setWritePoints] = useState('');
  const [writeResult, setWriteResult] = useState<any>(null);

  // Rewriter state
  const [rewriteSubject, setRewriteSubject] = useState('');
  const [rewriteBody, setRewriteBody] = useState('');
  const [rewriteGoal, setRewriteGoal] = useState('clarity');
  const [rewriteResult, setRewriteResult] = useState<any>(null);

  // Follow-up state
  const [origSubject, setOrigSubject] = useState('');
  const [origBody, setOrigBody] = useState('');
  const [daysSinceSent, setDaysSinceSent] = useState('3');
  const [followupResult, setFollowupResult] = useState<any>(null);

  // Sentiment state
  const [replyText, setReplyText] = useState('');
  const [sentimentResult, setSentimentResult] = useState<any>(null);

  // Analytics & Recommendations state
  const [range, setRange] = useState('30d');
  const [question, setQuestion] = useState('');
  const [recResult, setRecResult] = useState<any>(null);
  const [qaResult, setQaResult] = useState<any>(null);

  const statusQuery = useQuery({
    queryKey: ['ai-status'],
    queryFn: getAiStatusRequest
  });

  const consentMutation = useMutation({
    mutationFn: updateAiConsentRequest,
    onSuccess: () => {
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey: ['ai-status'] });
    },
    onError: (err) => setErrorMsg(extractApiError(err))
  });

  const invalidateUsage = () => queryClient.invalidateQueries({ queryKey: ['ai-status'] });

  const writeMutation = useMutation({
    mutationFn: aiWriteRequest,
    onSuccess: (data) => {
      setErrorMsg('');
      setWriteResult(data.result);
      invalidateUsage();
    },
    onError: (err) => setErrorMsg(extractApiError(err))
  });

  const rewriteMutation = useMutation({
    mutationFn: aiRewriteRequest,
    onSuccess: (data) => {
      setErrorMsg('');
      setRewriteResult(data.result);
      invalidateUsage();
    },
    onError: (err) => setErrorMsg(extractApiError(err))
  });

  const followupMutation = useMutation({
    mutationFn: aiFollowupRequest,
    onSuccess: (data) => {
      setErrorMsg('');
      setFollowupResult(data.result);
      invalidateUsage();
    },
    onError: (err) => setErrorMsg(extractApiError(err))
  });

  const sentimentMutation = useMutation({
    mutationFn: aiSentimentRequest,
    onSuccess: (data) => {
      setErrorMsg('');
      setSentimentResult(data.result);
      invalidateUsage();
    },
    onError: (err) => setErrorMsg(extractApiError(err))
  });

  const recMutation = useMutation({
    mutationFn: aiRecommendationsRequest,
    onSuccess: (data) => {
      setErrorMsg('');
      setRecResult(data.result);
      invalidateUsage();
    },
    onError: (err) => setErrorMsg(extractApiError(err))
  });

  const qaMutation = useMutation({
    mutationFn: aiAnalyticsQaRequest,
    onSuccess: (data) => {
      setErrorMsg('');
      setQaResult(data.result);
      invalidateUsage();
    },
    onError: (err) => setErrorMsg(extractApiError(err))
  });

  const status = statusQuery.data;
  const canUseAi = Boolean(status?.configured && status?.aiConsent);

  const openInComposer = (subject: string, bodyText: string) => {
    navigate('/compose', { state: { draft: { subject, bodyText } } });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-ink">AI Assistant</h1>
            <Badge variant="blue">{status?.model || 'gpt-4o-mini'}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Structured AI writing, follow-ups, sentiment analysis, and analytics recommendations with explicit consent.
          </p>
        </div>

        {status?.usage && (
          <div className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink-secondary">
            Weekly quota:{' '}
            <strong>{status.usage.requestsLast7d ?? status.usage.requestsLast24h}</strong> /{' '}
            {status.usage.weeklyLimit ?? status.usage.dailyLimit} requests
          </div>
        )}
      </div>

      {statusQuery.isLoading ? (
        <LoadingState label="Loading AI preferences..." />
      ) : (
        <div className="space-y-3">
          {!status?.configured && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
              OpenAI API key is not configured on the server yet. Add <code>OPENAI_API_KEY</code>{' '}
              in <code>server/.env</code> (see <code>docs/HUMAN_ACTION_REQUIRED.md</code>).
            </div>
          )}

          <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-ink">External AI Processing Consent</p>
                <p className="text-[11px] text-ink-muted">
                  Only redacted text or pre-aggregated analytics you submit here are sent to OpenAI.
                </p>
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={Boolean(status?.aiConsent)}
                disabled={consentMutation.isPending}
                onChange={(e) => consentMutation.mutate(e.target.checked)}
                className="h-4 w-4 rounded border-border text-accent focus:ring-accent"
              />
              {status?.aiConsent ? 'Consent Enabled' : 'Enable AI Features'}
            </label>
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-border pb-2" role="tablist">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setErrorMsg('');
                setActiveTab(tab.id);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                active ? 'bg-accent-soft text-accent' : 'text-ink-secondary hover:bg-surface'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Email Writer */}
      {activeTab === 'writer' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              writeMutation.mutate({
                goal: writeGoal,
                recipientRole: writeRole,
                tone: writeTone,
                keyPoints: writePoints
              });
            }}
            className="space-y-3 rounded-lg border border-border bg-surface p-4"
          >
            <Input
              label="Email goal"
              required
              placeholder="Schedule a 15-minute product demo for BoxTracker"
              value={writeGoal}
              onChange={(e) => setWriteGoal(e.target.value)}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Recipient role (optional)"
                placeholder="VP of Sales"
                value={writeRole}
                onChange={(e) => setWriteRole(e.target.value)}
              />
              <div className="space-y-1.5">
                <label htmlFor="write-tone" className="block text-xs font-medium text-ink">
                  Tone
                </label>
                <select
                  id="write-tone"
                  value={writeTone}
                  onChange={(e) => setWriteTone(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink"
                >
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="concise">Concise</option>
                  <option value="persuasive">Persuasive</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="write-points" className="block text-xs font-medium text-ink">
                Key points (optional)
              </label>
              <textarea
                id="write-points"
                rows={4}
                placeholder="Mention open tracking, bot filtering, and free plan..."
                value={writePoints}
                onChange={(e) => setWritePoints(e.target.value)}
                className="w-full rounded-md border border-border bg-surface p-2.5 text-sm text-ink"
              />
            </div>
            <Button type="submit" disabled={!canUseAi} loading={writeMutation.isPending}>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Generate Draft
            </Button>
          </form>

          <div className="rounded-lg border border-border bg-surface p-4">
            <h2 className="text-sm font-semibold text-ink">Generated Draft</h2>
            {!writeResult ? (
              <p className="mt-2 text-xs text-ink-muted">
                Your AI-generated subject, body, and tips will appear here.
              </p>
            ) : (
              <div className="mt-3 space-y-3 text-xs">
                <div>
                  <p className="font-medium text-ink-muted">Subject</p>
                  <p className="mt-0.5 font-medium text-ink">{writeResult.subject}</p>
                </div>
                <div>
                  <p className="font-medium text-ink-muted">Body</p>
                  <pre className="mt-1 whitespace-pre-wrap rounded border border-border bg-canvas p-3 font-sans text-xs text-ink">
                    {writeResult.bodyText}
                  </pre>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => openInComposer(writeResult.subject, writeResult.bodyText)}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Use in Composer
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Rewriter */}
      {activeTab === 'rewrite' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              rewriteMutation.mutate({
                subject: rewriteSubject,
                bodyText: rewriteBody,
                goal: rewriteGoal
              });
            }}
            className="space-y-3 rounded-lg border border-border bg-surface p-4"
          >
            <Input
              label="Original subject (optional)"
              value={rewriteSubject}
              onChange={(e) => setRewriteSubject(e.target.value)}
            />
            <div className="space-y-1.5">
              <label htmlFor="rewrite-goal" className="block text-xs font-medium text-ink">
                Improvement goal
              </label>
              <select
                id="rewrite-goal"
                value={rewriteGoal}
                onChange={(e) => setRewriteGoal(e.target.value)}
                className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink"
              >
                <option value="clarity">Clarity</option>
                <option value="concise">More Concise</option>
                <option value="persuasive">More Persuasive</option>
                <option value="friendly">Friendlier</option>
                <option value="formal">More Formal</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="rewrite-body" className="block text-xs font-medium text-ink">
                Original email body
              </label>
              <textarea
                id="rewrite-body"
                rows={5}
                required
                value={rewriteBody}
                onChange={(e) => setRewriteBody(e.target.value)}
                className="w-full rounded-md border border-border bg-surface p-2.5 text-sm text-ink"
              />
            </div>
            <Button type="submit" disabled={!canUseAi} loading={rewriteMutation.isPending}>
              Improve Email
            </Button>
          </form>

          <div className="rounded-lg border border-border bg-surface p-4">
            <h2 className="text-sm font-semibold text-ink">Improved Version</h2>
            {!rewriteResult ? (
              <p className="mt-2 text-xs text-ink-muted">Submit an email draft to see improvements.</p>
            ) : (
              <div className="mt-3 space-y-3 text-xs">
                <p className="font-medium text-ink">{rewriteResult.improvedSubject}</p>
                <pre className="whitespace-pre-wrap rounded border border-border bg-canvas p-3 font-sans text-xs text-ink">
                  {rewriteResult.improvedBodyText}
                </pre>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    openInComposer(rewriteResult.improvedSubject, rewriteResult.improvedBodyText)
                  }
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Use in Composer
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Follow-up */}
      {activeTab === 'followup' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              followupMutation.mutate({
                originalSubject: origSubject,
                originalBodyText: origBody,
                daysSinceSent: Number(daysSinceSent)
              });
            }}
            className="space-y-3 rounded-lg border border-border bg-surface p-4"
          >
            <Input
              label="Original subject"
              required
              value={origSubject}
              onChange={(e) => setOrigSubject(e.target.value)}
            />
            <Input
              label="Days since sent"
              type="number"
              min={0}
              max={365}
              value={daysSinceSent}
              onChange={(e) => setDaysSinceSent(e.target.value)}
            />
            <div className="space-y-1.5">
              <label htmlFor="orig-body" className="block text-xs font-medium text-ink">
                Original email text
              </label>
              <textarea
                id="orig-body"
                rows={4}
                required
                value={origBody}
                onChange={(e) => setOrigBody(e.target.value)}
                className="w-full rounded-md border border-border bg-surface p-2.5 text-sm text-ink"
              />
            </div>
            <Button type="submit" disabled={!canUseAi} loading={followupMutation.isPending}>
              Generate Follow-up
            </Button>
          </form>

          <div className="rounded-lg border border-border bg-surface p-4">
            <h2 className="text-sm font-semibold text-ink">Follow-up Draft</h2>
            {!followupResult ? (
              <p className="mt-2 text-xs text-ink-muted">Follow-up suggestion will appear here.</p>
            ) : (
              <div className="mt-3 space-y-3 text-xs">
                <p className="font-medium text-ink">{followupResult.subject}</p>
                <pre className="whitespace-pre-wrap rounded border border-border bg-canvas p-3 font-sans text-xs text-ink">
                  {followupResult.bodyText}
                </pre>
                <p className="text-ink-muted">Timing: {followupResult.timingSuggestion}</p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => openInComposer(followupResult.subject, followupResult.bodyText)}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Use in Composer
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Sentiment */}
      {activeTab === 'sentiment' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sentimentMutation.mutate({ replyText });
            }}
            className="space-y-3 rounded-lg border border-border bg-surface p-4"
          >
            <div className="space-y-1.5">
              <label htmlFor="reply-text" className="block text-xs font-medium text-ink">
                Recipient reply text
              </label>
              <textarea
                id="reply-text"
                rows={5}
                required
                placeholder="Paste the recipient's reply here..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full rounded-md border border-border bg-surface p-2.5 text-sm text-ink"
              />
            </div>
            <Button type="submit" disabled={!canUseAi} loading={sentimentMutation.isPending}>
              Analyze Sentiment
            </Button>
          </form>

          <div className="rounded-lg border border-border bg-surface p-4">
            <h2 className="text-sm font-semibold text-ink">Sentiment Result</h2>
            {!sentimentResult ? (
              <p className="mt-2 text-xs text-ink-muted">Classification and next steps appear here.</p>
            ) : (
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <Badge variant="blue">{sentimentResult.sentiment}</Badge>
                  <span className="text-ink-muted">
                    Confidence: {Math.round(sentimentResult.confidence * 100)}%
                  </span>
                </div>
                <p className="text-ink">{sentimentResult.summary}</p>
                <p className="text-ink-secondary">
                  <strong>Next step:</strong> {sentimentResult.suggestedNextStep}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Analytics & Recommendations */}
      {activeTab === 'analytics' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Analytics range"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-ink"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="all">All time</option>
            </select>
            <Button
              size="sm"
              disabled={!canUseAi}
              loading={recMutation.isPending}
              onClick={() => recMutation.mutate({ range })}
            >
              Generate Recommendations
            </Button>
          </div>

          {recResult && (
            <div className="space-y-2 rounded-lg border border-border bg-surface p-4 text-xs">
              <p className="font-semibold text-ink">{recResult.headline}</p>
              <div className="space-y-2">
                {recResult.recommendations.map((rec: any, idx: number) => (
                  <div key={idx} className="rounded border border-border-subtle bg-canvas p-2.5">
                    <div className="flex items-center gap-2">
                      <Badge variant={rec.priority === 'high' ? 'warning' : 'neutral'}>
                        {rec.priority}
                      </Badge>
                      <span className="font-medium text-ink">{rec.title}</span>
                    </div>
                    <p className="mt-1 text-ink-secondary">{rec.rationale}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              qaMutation.mutate({ question, range });
            }}
            className="space-y-3 rounded-lg border border-border bg-surface p-4"
          >
            <Input
              label="Ask Analytics Assistant"
              required
              placeholder="How is my estimated open rate trending compared to clicks?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <Button type="submit" size="sm" disabled={!canUseAi} loading={qaMutation.isPending}>
              Ask Assistant
            </Button>

            {qaResult && (
              <div className="mt-3 space-y-2 border-t border-border pt-3 text-xs">
                <p className="text-ink">{qaResult.answer}</p>
                {qaResult.citedMetrics?.length > 0 && (
                  <p className="text-[11px] text-ink-muted">
                    Cited: {qaResult.citedMetrics.join(', ')}
                  </p>
                )}
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
