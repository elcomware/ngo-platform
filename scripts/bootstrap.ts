import 'dotenv/config'
import { pathToFileURL } from 'node:url'
import { getPayload, type Payload } from 'payload'
import { z } from 'zod'
import { passwordMessage, validPassword } from '../src/cms/password'

class BootstrapError extends Error {}
type BootstrapResult = 'created' | 'already-exists'

async function ownerState(payload: Payload, email: string): Promise<'matching' | 'occupied' | 'empty'> {
  const count = await payload.count({ collection: 'users', overrideAccess: true })
  if (count.totalDocs === 0) return 'empty'
  const matching = await payload.find({
    collection: 'users',
    overrideAccess: true,
    depth: 0,
    limit: 1,
    where: { email: { equals: email } },
    select: { owner: true },
  })
  return matching.docs[0]?.owner === true ? 'matching' : 'occupied'
}

export async function bootstrapOwner(
  payload: Payload,
  email: string,
  password: string,
): Promise<BootstrapResult> {
  const address = email.trim().toLowerCase()
  if (!z.email().safeParse(address).success)
    throw new BootstrapError('Set BOOTSTRAP_EMAIL to a valid email address.')
  const occupied = 'Accounts already exist. Sign in as a current owner to manage additional owners.'
  const state = await ownerState(payload, address)
  if (state === 'matching') return 'already-exists'
  if (state === 'occupied') throw new BootstrapError(occupied)
  if (!validPassword(password))
    throw new BootstrapError(`BOOTSTRAP_PASSWORD is invalid. ${passwordMessage}`)
  try {
    await payload.create({
      collection: 'users',
      depth: 0,
      overrideAccess: true,
      context: { bootstrapOwner: true },
      data: { email: address, password, name: 'Organisation owner', owner: true },
    })
    return 'created'
  } catch (error) {
    // Another bootstrap may have committed between the initial check and the locked create.
    const current = await ownerState(payload, address)
    if (current === 'matching') return 'already-exists'
    if (current === 'occupied') throw new BootstrapError(occupied)
    throw error
  }
}

async function main() {
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })
  try {
    const result = await bootstrapOwner(
      payload,
      process.env.BOOTSTRAP_EMAIL ?? '',
      process.env.BOOTSTRAP_PASSWORD ?? '',
    )
    console.log(result === 'created' ? 'First owner created.' : 'The requested owner already exists.')
  } finally {
    await payload.destroy()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(
      error instanceof BootstrapError
        ? error.message
        : 'Owner bootstrap failed. Check deployment configuration, database migrations and account input.',
    )
    process.exitCode = 1
  })
}
