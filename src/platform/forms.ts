import { z } from 'zod'

export const enquiryInput = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  message: z.string().trim().max(4000).optional().default(''),
  kind: z.enum(['contact', 'volunteer', 'newsletter']).default('contact'),
  consent: z.literal(true),
  website: z.literal('').optional().default(''),
}).superRefine((value, ctx) => {
  if (value.kind !== 'newsletter' && value.message.length < 10)
    ctx.addIssue({ code: 'custom', path: ['message'], message: 'Please write at least ten characters.' })
}).transform(value => ({ ...value, message: value.message || 'I would like newsletter updates.' }))

export function sameOrigin(origin: string | null, configured: string): boolean {
  if (!origin) return false
  try { return new URL(origin).origin === new URL(configured).origin } catch { return false }
}
