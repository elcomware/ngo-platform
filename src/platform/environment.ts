import { z } from 'zod'

const schema = z.object({
  DATABASE_URL: z.string().regex(/^postgres(?:ql)?:\/\//, 'A PostgreSQL connection string is required.'),
  PAYLOAD_SECRET: z.string().min(32, 'Generate a secret of at least 32 characters.'),
  SERVER_URL: z.url().refine(value => ['http:', 'https:'].includes(new URL(value).protocol)),
})

export function readEnvironment(source: Record<string, string | undefined> = process.env) {
  const result = schema.safeParse(source)
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map(issue => String(issue.path[0])))].join(', ')
    throw new Error(`Invalid environment: ${fields}. Follow .env.example; values are not logged.`)
  }
  const storageKeys = ['S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'] as const
  const storageValues = storageKeys.map(key => source[key]?.trim()).filter(Boolean)
  if (storageValues.length && storageValues.length !== storageKeys.length) throw new Error('S3 configuration is incomplete. Configure bucket and both credentials together.')
  return { ...result.data, SERVER_URL: new URL(result.data.SERVER_URL).origin, storageEnabled: storageValues.length === storageKeys.length }
}

