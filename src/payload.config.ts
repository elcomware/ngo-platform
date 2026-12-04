import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig, type EmailAdapter } from 'payload'
import sharp from 'sharp'
import { collections, globals } from './cms'
import { readEnvironment } from './platform/environment'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const env = readEnvironment()
const disabledEmail: EmailAdapter = () => ({
  name: 'disabled-until-configured', defaultFromAddress: 'unconfigured@example.test', defaultFromName: 'NGO Platform',
  sendEmail: async () => { throw new Error('Email delivery is not configured. Ask the platform owner for account assistance.') },
})

export default buildConfig({
  secret: env.PAYLOAD_SECRET,
  serverURL: env.SERVER_URL,
  cors: [env.SERVER_URL], csrf: [env.SERVER_URL],
  admin: {
    user: 'users', importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: '— NGO Platform', description: 'Your organisation’s content and digital workspace.' },
    components: {
      Nav: '/admin/WorkspaceNavigation#WorkspaceNavigation',
      views: { dashboard: { Component: '/admin/WorkspaceDashboardView#WorkspaceDashboardView' } },
      beforeLogin: ['/admin/BrandIdentity#LoginWelcome'],
      graphics: { Logo: '/admin/Workspace#WorkspaceLogo', Icon: '/admin/Workspace#WorkspaceIcon' },
    },
  },
  db: postgresAdapter({ pool: { connectionString: env.DATABASE_URL }, push: false, migrationDir: path.resolve(dirname, 'migrations') }),
  editor: lexicalEditor(),
  collections: collections.map(collection => collection.slug === 'media' ? {
    ...collection, upload: { ...(typeof collection.upload === 'object' ? collection.upload : {}), staticDir: path.resolve(/* turbopackIgnore: true */ process.env.MEDIA_DIR || 'media') },
  } : collection),
  globals,
  localization: { locales: [{ code: 'en', label: 'English' }, { code: 'fr', label: 'Français' }], defaultLocale: 'en', fallback: true },
  email: process.env.SMTP_HOST && process.env.SMTP_FROM_ADDRESS ? nodemailerAdapter({
    defaultFromAddress: process.env.SMTP_FROM_ADDRESS,
    defaultFromName: process.env.SMTP_FROM_NAME || 'NGO Platform',
    skipVerify: true,
    transportOptions: {
      host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || '587'), secure: process.env.SMTP_PORT === '465',
      ...(process.env.SMTP_USER ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } } : {}),
    },
  }) : disabledEmail,
  plugins: [s3Storage({
    enabled: env.storageEnabled, alwaysInsertFields: true, collections: { media: true },
    bucket: process.env.S3_BUCKET || 'not-configured',
    config: {
      region: process.env.S3_REGION || 'us-east-1',
      ...(process.env.S3_ENDPOINT ? { endpoint: process.env.S3_ENDPOINT, forcePathStyle: true } : {}),
      ...(env.storageEnabled ? { credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! } } : {}),
    },
  })],
  upload: { limits: { fileSize: 20 * 1024 * 1024 } },
  sharp,
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  graphQL: { disable: true },
})

