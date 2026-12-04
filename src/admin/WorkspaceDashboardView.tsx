import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'
import { Workspace } from './Workspace'

/**
 * Payload v3.94's Root View already provides the admin shell/template.
 * Do not wrap this in DefaultTemplate or it doubles the nav/header.
 * The custom component replaces the *dashboard content* only.
 */
export async function WorkspaceDashboardView({ initPageResult, user }: AdminViewServerProps) {
  if (!user) redirect('/admin/login')
  return <Workspace payload={initPageResult.req.payload} user={user} />
}
