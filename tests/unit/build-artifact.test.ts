import { lstat, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { sanitizeStandalone } from '../../scripts/sanitize-build.mjs'

let sandbox: string
let standalone: string

beforeEach(async () => {
  sandbox = await realpath(await mkdtemp(join(tmpdir(), 'ngo-build-artifact-')))
  standalone = join(sandbox, '.next', 'standalone')
})

afterEach(async () => {
  await rm(sandbox, { recursive: true, force: true })
})

test('removes generated dotenv copies recursively and preserves every other file', async () => {
  const nested = join(standalone, 'app')
  await mkdir(nested, { recursive: true })
  const rootCopy = join(standalone, '.env')
  const productionCopy = join(nested, '.env.production')
  const exampleCopy = join(nested, '.env.example')
  const source = join(sandbox, '.env')
  const server = join(standalone, 'server.js')
  const shellConfig = join(nested, '.envrc')
  const ordinaryFile = 'test marker'
  const removed = [rootCopy, productionCopy, exampleCopy]
  const preserved = [source, server, shellConfig]
  await Promise.all([...removed, ...preserved].map((file) => writeFile(file, ordinaryFile)))

  await sanitizeStandalone(standalone)
  await sanitizeStandalone(standalone)

  for (const file of removed) await expect(lstat(file)).rejects.toMatchObject({ code: 'ENOENT' })
  for (const file of preserved) await expect(readFile(file, 'utf8')).resolves.toBe(ordinaryFile)
})

test('fails if the standalone output is missing', async () => {
  await mkdir(join(sandbox, '.next'))
  await expect(sanitizeStandalone(standalone)).rejects.toMatchObject({ code: 'ENOENT' })
})

test.each(['.cache', '.data', 'media'])('rejects an emitted %s input directory', async (name) => {
  const unexpected = join(standalone, name)
  await mkdir(unexpected, { recursive: true })
  const marker = join(unexpected, 'keep.txt')
  await writeFile(marker, 'test marker')

  await expect(sanitizeStandalone(standalone)).rejects.toThrow(`excluded build input ${name}`)
  await expect(readFile(marker, 'utf8')).resolves.toBe('test marker')
})

test('does not follow directories linked from inside standalone output', async () => {
  await mkdir(standalone, { recursive: true })
  const outside = join(sandbox, 'outside')
  const marker = join(outside, '.env')
  await mkdir(outside)
  await writeFile(marker, 'test marker')
  const link = join(standalone, 'linked-directory')
  await symlink(outside, link, 'dir')

  await sanitizeStandalone(standalone)

  expect((await lstat(link)).isSymbolicLink()).toBe(true)
  await expect(readFile(marker, 'utf8')).resolves.toBe('test marker')
})

test('rejects a symlinked build ancestor and preserves its target', async () => {
  const externalOutput = join(sandbox, 'external', 'standalone')
  await mkdir(externalOutput, { recursive: true })
  const outsideEnv = join(externalOutput, '.env')
  await writeFile(outsideEnv, 'test marker')
  await symlink(join(sandbox, 'external'), join(sandbox, '.next'), 'dir')

  await expect(sanitizeStandalone(standalone)).rejects.toThrow('must use real directories')
  await expect(readFile(outsideEnv, 'utf8')).resolves.toBe('test marker')
})

test('rejects a dotenv symlink instead of touching its target', async () => {
  await mkdir(standalone, { recursive: true })
  const outside = join(sandbox, 'external.txt')
  await writeFile(outside, 'test marker')
  const link = join(standalone, '.env.production')
  await symlink(outside, link, 'file')

  await expect(sanitizeStandalone(standalone)).rejects.toThrow('must be a regular file')
  await expect(readFile(outside, 'utf8')).resolves.toBe('test marker')
})
