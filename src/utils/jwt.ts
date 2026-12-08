/** Decodifica o payload de um JWT sem validar assinatura (só leitura no client). */
export function decodeJwtPayload(
  token: string
): Record<string, unknown> | null {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const padded =
      part.replace(/-/g, '+').replace(/_/g, '/') +
      '='.repeat((4 - (part.length % 4)) % 4)
    const json = atob(padded)
    return JSON.parse(json) as Record<string, unknown>
  } catch {
    return null
  }
}

export function isAccessExpired(accessToken: string): boolean {
  const payload = decodeJwtPayload(accessToken)
  const exp = payload?.exp
  if (typeof exp !== 'number') return false
  return exp * 1000 <= Date.now()
}
