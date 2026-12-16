export interface User {
  id: string;
  name: string;
  email: string;
  role?: string;
  aiConsent?: boolean;
  preferences?: {
    defaultTrackingEnabled?: boolean;
    timezone?: string;
    aiConsent?: boolean;
  };
  createdAt?: string;
}

export interface ConnectedAccount {
  id: string;
  provider: 'gmail' | 'smtp';
  emailAddress: string;
  displayName?: string;
  status: 'connected' | 'disconnected' | 'revoked' | 'error';
  smtpHost?: string;
  smtpPort?: number;
  smtpSecure?: boolean;
  lastVerifiedAt?: string;
  lastError?: string | null;
}

export interface EmailRecipientSummary {
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  recipientEmails?: string[];
}

export interface EmailItem {
  id: string;
  subject: string;
  bodyHtml?: string;
  bodyText?: string;
  provider: 'gmail' | 'smtp';
  status: 'queued' | 'sent' | 'partial_failure' | 'failed' | 'draft';
  trackingEnabled: boolean;
  isDemo?: boolean;
  sentAt?: string;
  createdAt: string;
  recipientSummary?: EmailRecipientSummary;
  trackingSummary?: {
    openCount?: number;
    clickCount?: number;
    lastOpenedAt?: string | null;
    totalOpens?: number;
    humanOpens?: number;
    totalClicks?: number;
    humanClicks?: number;
    lastActivityAt?: string | null;
  };
}

export interface TrackingEventItem {
  id: string;
  emailId: string;
  recipientId: string;
  eventType: 'open' | 'click';
  classification: 'likely_human' | 'proxy_or_mpp' | 'bot_or_scanner' | 'unknown';
  classificationReason?: string;
  destinationUrl?: string;
  emailSubject?: string | null;
  recipientEmail?: string | null;
  occurredAt: string;
}

export interface AnalyticsOverviewMetrics {
  totalEmailsSent: number;
  totalTrackedEmails: number;
  totalDeliveredRecipients: number;
  connectedAccountsCount: number;
  recordedOpenEvents: number;
  likelyHumanOpenEvents: number;
  proxyOrBotOpenEvents: number;
  uniqueRecipientsOpened?: number;
  uniqueRecipientsOpenedLikelyHuman: number;
  estimatedOpenRate: number;
  recordedClickEvents: number;
  likelyHumanClickEvents: number;
  uniqueRecipientsClicked: number;
  clickThroughRate: number;
}

export interface AnalyticsTimeSeriesPoint {
  date: string;
  emailsSent: number;
  recordedOpens: number;
  likelyHumanOpens: number;
  recordedClicks: number;
  likelyHumanClicks: number;
}

export interface AnalyticsOverviewResponse {
  range: string;
  metrics: AnalyticsOverviewMetrics;
  timeSeries: AnalyticsTimeSeriesPoint[];
}

export interface ClickReportRow {
  destinationUrl: string;
  totalClicks: number;
  likelyHumanClicks: number;
  botOrProxyClicks: number;
  uniqueRecipients: number;
  lastClickedAt: string;
}

export interface RecipientEngagementRow {
  recipientEmail: string;
  emailsReceived: number;
  deliveredCount: number;
  recordedOpens: number;
  likelyHumanOpens: number;
  recordedClicks: number;
  lastActivityAt: string | null;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
