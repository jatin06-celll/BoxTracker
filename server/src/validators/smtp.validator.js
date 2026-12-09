import { z } from 'zod';

const smtpBaseFields = {
  displayName: z.string().trim().max(120, 'Display name must be at most 120 characters').optional().default(''),
  host: z
    .string({ required_error: 'SMTP host is required' })
    .trim()
    .min(1, 'SMTP host is required')
    .max(255, 'SMTP host is too long'),
  port: z.coerce
    .number({ invalid_type_error: 'Port must be a valid number' })
    .int()
    .min(1, 'Port must be between 1 and 65535')
    .max(65535, 'Port must be between 1 and 65535'),
  secure: z.boolean().default(true),
  username: z
    .string({ required_error: 'SMTP username is required' })
    .trim()
    .min(1, 'SMTP username is required')
    .max(255, 'SMTP username is too long')
};

export const testSmtpSchema = z.object({
  ...smtpBaseFields,
  password: z
    .string({ required_error: 'SMTP password is required' })
    .min(1, 'SMTP password is required')
    .max(512, 'SMTP password is too long')
});

export const createSmtpSchema = z.object({
  emailAddress: z
    .string({ required_error: 'Sender email address is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid sender email address'),
  ...smtpBaseFields,
  password: z
    .string({ required_error: 'SMTP password is required' })
    .min(1, 'SMTP password is required')
    .max(512, 'SMTP password is too long')
});

export const updateSmtpSchema = z.object({
  displayName: z.string().trim().max(120).optional(),
  host: z.string().trim().min(1).max(255).optional(),
  port: z.coerce.number().int().min(1).max(65535).optional(),
  secure: z.boolean().optional(),
  username: z.string().trim().min(1).max(255).optional(),
  password: z.string().min(1).max(512).optional()
});
