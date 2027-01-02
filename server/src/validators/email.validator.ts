import { z } from 'zod';

export const recipientInputSchema = z.object({
  email: z
    .string({ required_error: 'Recipient email is required' })
    .trim()
    .toLowerCase()
    .email('Invalid recipient email address'),
  name: z.string().trim().max(120).optional().default('')
});

export const sendEmailSchema = z.object({
  connectedAccountId: z
    .string({ required_error: 'Sender account is required' })
    .trim()
    .min(1, 'Sender account is required'),
  recipients: z
    .array(recipientInputSchema)
    .min(1, 'At least one recipient is required')
    .max(50, 'Maximum 50 recipients per email'),
  subject: z
    .string({ required_error: 'Subject is required' })
    .trim()
    .min(1, 'Subject cannot be empty')
    .max(500, 'Subject must be at most 500 characters'),
  bodyHtml: z
    .string({ required_error: 'Email body is required' })
    .trim()
    .min(1, 'Email body cannot be empty')
    .max(200000, 'Email body is too large'),
  bodyText: z.string().max(200000).optional().default(''),
  trackingEnabled: z.boolean().optional(),
  openTrackingEnabled: z.boolean().optional(),
  linkTrackingEnabled: z.boolean().optional(),
  idempotencyKey: z.string().trim().min(1).max(128).optional()
});
