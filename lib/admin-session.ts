import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

export const ADMIN_COOKIE = 'matura_admin'

function getPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD
  return password && password.length > 0 ? password : null
}

export function isAdminConfigured() {
  return getPassword() !== null
}

function sessionToken(password: string) {
  return createHmac('sha256', password).update('matura-admin-session-v1').digest('hex')
}

function safeEqual(a: string, b: string) {
  const hashA = createHmac('sha256', 'compare').update(a).digest()
  const hashB = createHmac('sha256', 'compare').update(b).digest()
  return timingSafeEqual(hashA, hashB)
}

export function verifyPassword(input: string): string | null {
  const password = getPassword()
  if (!password || !safeEqual(input, password)) return null
  return sessionToken(password)
}

export async function isAdmin(): Promise<boolean> {
  const password = getPassword()
  if (!password) return false
  const cookie = (await cookies()).get(ADMIN_COOKIE)?.value
  return !!cookie && safeEqual(cookie, sessionToken(password))
}
