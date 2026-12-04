import {
  APIError,
  type TextareaField,
  type RichTextField,
  type SelectField,
  type TextField,
  type UploadField,
} from 'payload'
import { isSafeHref } from '../platform/links'

type SingleText = Extract<TextField, { hasMany?: false }>
export const text = (name: string, maxLength = 160, required = false): SingleText => ({
  name,
  type: 'text',
  maxLength,
  required,
})
export const paragraph = (name: string, maxLength = 2400, required = false): TextareaField => ({
  name,
  type: 'textarea',
  maxLength,
  required,
})
export const select = (name: string, options: string[], defaultValue?: string): SelectField => ({
  name,
  type: 'select',
  options,
  required: true,
  ...(defaultValue === undefined ? {} : { defaultValue }),
})
export function validRichLinks(value: unknown): boolean {
  const root = value && typeof value === 'object' && 'root' in value ? value.root : undefined
  const pending: unknown[] = [root]
  while (pending.length) {
    const node = pending.pop()
    if (!node || typeof node !== 'object') continue
    if ('type' in node && (node.type === 'link' || node.type === 'autolink')) {
      const fields = 'fields' in node ? node.fields : undefined
      const fieldURL = fields && typeof fields === 'object' && 'url' in fields ? fields.url : undefined
      const nodeURL = 'url' in node ? node.url : undefined
      for (const url of [fieldURL, nodeURL]) if (url != null && !isSafeHref(url)) return false
    }
    if ('children' in node && Array.isArray(node.children)) {
      for (const child of node.children) pending.push(child)
    }
  }
  return true
}
export const rich = (name: string): RichTextField => ({
  name,
  type: 'richText',
  hooks: {
    beforeValidate: [
      ({ value }) => {
        if (!validRichLinks(value)) throw new APIError('Enter a safe link in the rich text.', 400)
        return value
      },
    ],
  },
})
export const media = (name: string, required = false): UploadField => ({
  name,
  type: 'upload',
  relationTo: 'media',
  required,
})
export const image = (name = 'image'): UploadField => ({
  ...media(name),
  filterOptions: { mimeType: { like: 'image/' } },
})
export const href = (name: string, required = false): SingleText => ({
  ...text(name, 2048, required),
  validate: (value) =>
    (!value && !required) ||
    (typeof value === 'string' && value.length <= 2048 && isSafeHref(value)) ||
    'Enter a safe website path or link.',
})
export const slugField = (): SingleText => ({
  ...text('slug', 100, true),
  index: true,
  unique: true,
  validate: (value) =>
    (typeof value === 'string' && value.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) ||
    'Use lowercase letters and numbers separated by single hyphens (up to 100 characters).',
  admin: { description: 'Used in the public URL. Changing a published slug changes its address.' },
})
