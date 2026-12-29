export function normalizeEntryKey(value: unknown) {
  if (typeof value !== 'string') {
    return null
  }

  const normalized = value.trim().normalize('NFC')
  return normalized.length > 0 ? normalized : null
}

export async function hashText(value: string) {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export async function constantTimeEqual(value: string, expected: string) {
  const valueHash = await hashText(value)
  const expectedHash = await hashText(expected)
  let different = valueHash.length ^ expectedHash.length

  for (let index = 0; index < valueHash.length; index += 1) {
    different |= valueHash.charCodeAt(index) ^ expectedHash.charCodeAt(index)
  }

  return different === 0
}

export function createOpaqueToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  )
}
