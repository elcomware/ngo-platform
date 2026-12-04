import { lstat, readdir, unlink } from 'node:fs/promises'
import { join, parse, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const dotenvFile = /^\.env(?:\..*)?$/
const privateBuildInputs = new Set(['.cache', '.data', 'media'])

async function requireRealDirectory(directory) {
  const { root } = parse(directory)
  let current = root
  for (const component of relative(root, directory).split(sep).filter(Boolean)) {
    current = join(current, component)
    if (!(await lstat(current)).isDirectory()) {
      throw new Error(`Standalone build path must use real directories (${current}).`)
    }
  }
}

async function cleanDirectory(directory, output) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (directory === output && privateBuildInputs.has(entry.name)) {
      throw new Error(`Standalone output contains the excluded build input ${entry.name}.`)
    }
    if (dotenvFile.test(entry.name)) {
      if (!entry.isFile()) {
        throw new Error(`Standalone dotenv entry must be a regular file (${relative(output, path)}).`)
      }
      await unlink(path)
    } else if (entry.isDirectory()) {
      await cleanDirectory(path, output)
    }
  }
}

export async function sanitizeStandalone(directory) {
  const output = resolve(directory)
  await requireRealDirectory(output)
  await cleanDirectory(output, output)
}

if (import.meta.main) {
  await sanitizeStandalone(fileURLToPath(new URL('../.next/standalone', import.meta.url)))
}
