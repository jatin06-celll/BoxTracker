import { z } from 'zod';

// Input schemas
export const aiPreferencesSchema = z.object({
  aiConsent: z.boolean({ required_error: 'aiConsent boolean is required' })
});

export const aiWriteSchema = z.object({
  goal: z.string().trim().min(5, 'Describe your email goal (min 5 chars)').max(1000),
  recipientRole: z.string().trim().max(120).optional().default(''),
  tone: z.enum(['professional', 'friendly', 'concise', 'persuasive']).optional().default('professional'),
  keyPoints: z.string().trim().max(1000).optional().default('')
});

export const aiRewriteSchema = z.object({
  subject: z.string().trim().max(500).optional().default(''),
  bodyText: z.string().trim().min(5, 'Provide email text to improve').max(5000),
  goal: z.enum(['clarity', 'concise', 'persuasive', 'friendly', 'formal']).optional().default('clarity')
});

export const aiFollowupSchema = z.object({
  originalSubject: z.string().trim().min(1, 'Original subject is required').max(500),
  originalBodyText: z.string().trim().min(5, 'Original email text is required').max(5000),
  daysSinceSent: z.coerce.number().int().min(0).max(365).optional().default(3),
  context: z.string().trim().max(1000).optional().default(''),
  tone: z.enum(['professional', 'friendly', 'concise']).optional().default('professional')
});

export const aiSentimentSchema = z.object({
  replyText: z.string().trim().min(3, 'Provide reply text to analyze').max(5000),
  emailId: z.string().trim().optional()
});

export const aiRecommendationsSchema = z.object({
  range: z.enum(['7d', '30d', '90d', 'all']).optional().default('30d')
});

export const aiAnalyticsQaSchema = z.object({
  question: z.string().trim().min(3, 'Enter a question about your analytics').max(500),
  range: z.enum(['7d', '30d', '90d', 'all']).optional().default('30d')
});

// Structured Output validation schemas (enforced on OpenAI JSON responses)
export const aiWriteOutputSchema = z.object({
  subject: z.string().min(1).max(300),
  bodyText: z.string().min(1).max(8000),
  tips: z.array(z.string()).max(5).default([])
});

export const aiRewriteOutputSchema = z.object({
  improvedSubject: z.string().min(1).max(300),
  improvedBodyText: z.string().min(1).max(8000),
  changesSummary: z.array(z.string()).max(6).default([])
});

export const aiFollowupOutputSchema = z.object({
  subject: z.string().min(1).max(300),
  bodyText: z.string().min(1).max(8000),
  timingSuggestion: z.string().min(1).max(300)
});

export const aiSentimentOutputSchema = z.object({
  sentiment: z.enum(['positive', 'neutral', 'negative', 'objection', 'out_of_office']),
  confidence: z.number().min(0).max(1),
  summary: z.string().min(1).max(500),
  suggestedNextStep: z.string().min(1).max(500)
});

export const aiRecommendationsOutputSchema = z.object({
  headline: z.string().min(1).max(300),
  recommendations: z
    .array(
      z.object({
        title: z.string().min(1).max(200),
        rationale: z.string().min(1).max(500),
        priority: z.enum(['high', 'medium', 'low'])
      })
    )
    .min(1)
    .max(5)
});

export const aiAnalyticsQaOutputSchema = z.object({
  answer: z.string().min(1).max(2000),
  citedMetrics: z.array(z.string()).max(10).default([]),
  caveats: z.array(z.string()).max(5).default([])
});
