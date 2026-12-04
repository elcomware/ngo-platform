import { createLocalReq, type Payload, type TypedUser } from 'payload'

import { resolvePrincipal } from '../cms/access'
import { workspaceNavSections } from './navigation-model'
import { readWorkspaceBrand } from './BrandIdentity'
import { workspaceStyleSheet } from './workspace-tokens'
import { WorkspaceNavigationClient } from './WorkspaceNavigationClient'


export async function WorkspaceNavigation({ payload, user }: { payload?: Payload; user?: TypedUser | null }) {
  const principal = payload && user
    ? await resolvePrincipal(await createLocalReq({ user }, payload)) : null
  const { shortName, logoUrl, branding } = await readWorkspaceBrand(payload)
  return <>
    <style data-ngo-workspace-tokens>{workspaceStyleSheet(branding)}</style>
    <WorkspaceNavigationClient
      organisation={shortName}
      imageUrl={logoUrl}
      userLabel={user?.email || 'Staff member'}
      sections={workspaceNavSections(principal)}
    />
  </>
}
