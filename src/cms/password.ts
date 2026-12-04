export const passwordMessage =
  'Use a password of 12 to 128 characters containing at least one non-space character.'

export function validPassword(value: unknown): value is string {
  if (typeof value !== 'string' || value.length < 12 || value.length > 256 || !value.trim())
    return false
  const characters = Array.from(value).length
  return characters >= 12 && characters <= 128
}
