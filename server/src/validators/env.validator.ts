import { z } from 'zod';

/**
 * Zod schema for validating server environment variables.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce
    .number({ invalid_type_error: 'PORT must be a valid number' })
    .int()
    .min(1, 'PORT must be >= 1')
    .max(65535, 'PORT must be <= 65535')
    .default(5000),
  MONGODB_URI: z
    .string({ required_error: 'MONGODB_URI is required' })
    .trim()
    .min(1, 'MONGODB_URI cannot be empty')
    .refine(
      (val) => val.startsWith('mongodb://') || val.startsWith('mongodb+srv://'),
      'MONGODB_URI must start with mongodb:// or mongodb+srv://'
    ),
  CORS_ORIGIN: z
    .string()
    .trim()
    .min(1, 'CORS_ORIGIN cannot be empty')
    .default('http://localhost:5173'),
  JWT_ACCESS_SECRET: z
    .string({ required_error: 'JWT_ACCESS_SECRET is required' })
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRES_IN: z
    .string()
    .trim()
    .min(1, 'JWT_ACCESS_EXPIRES_IN cannot be empty')
    .default('15m'),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce
    .number({ invalid_type_error: 'JWT_REFRESH_EXPIRES_DAYS must be a valid number' })
    .int()
    .min(1)
    .max(90)
    .default(7),
  BCRYPT_ROUNDS: z.coerce
    .number({ invalid_type_error: 'BCRYPT_ROUNDS must be a valid number' })
    .int()
    .min(4)
    .max(14)
    .default(12),
  CREDENTIAL_ENCRYPTION_KEY: z
    .string({ required_error: 'CREDENTIAL_ENCRYPTION_KEY is required' })
    .min(32, 'CREDENTIAL_ENCRYPTION_KEY must be at least 32 characters'),
  FRONTEND_URL: z
    .string()
    .trim()
    .url('FRONTEND_URL must be a valid URL')
    .default('http://localhost:5173'),
  TRACKING_BASE_URL: z
    .string()
    .trim()
    .url('TRACKING_BASE_URL must be a valid URL')
    .default('http://localhost:5000'),
  GOOGLE_CLIENT_ID: z.string().trim().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().trim().optional().default(''),
  GOOGLE_REDIRECT_URI: z.string().trim().optional().default(''),
  OPENAI_API_KEY: z.string().trim().optional().default(''),
  OPENAI_MODEL: z.string().trim().min(1).default('gpt-4o-mini'),
  AI_API_KEY: z.string().trim().optional().default(''),
  AI_BASE_URL: z
    .string()
    .trim()
    .url('AI_BASE_URL must be a valid URL')
    .default('https://generativelanguage.googleapis.com/v1beta/openai'),
  AI_MODEL: z.string().trim().min(1).default('gemini-3.5-flash-lite'),
  AI_DAILY_REQUEST_LIMIT: z.coerce.number().int().min(1).max(1000).default(50),
  SERVE_CLIENT: z
    .enum(['true', 'false'])
    .optional()
    .default('false'),
  APP_TIMEZONE: z.string().trim().min(1).optional().default('Asia/Kolkata')
});

export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Parses and validates raw environment variables.
 * Throws an Error with field-level messages if validation fails.
 */
export function validateEnv(rawEnv: Record<string, string | undefined> = process.env): EnvConfig {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  return result.data;
}
