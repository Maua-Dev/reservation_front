/** Decodifica o payload de um JWT sem validar assinatura (só leitura no client). */
export function decodeJwtPayload(
  token: string
): Record<string, unknown> | null {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const padded = part.replace(/-/g, '+').replace(/_/g, '/')
    const json = atob(padded)
    return JSON.parse(json) as Record<string, unknown>
  } catch {
    return null
  }
}
