import { useContext } from 'react'
import { UserContext } from '../contexts/user-context'
import { readStoredUser } from '@/services/user-service'
import { useQuery } from '@tanstack/react-query'
import type { User } from '@/app/types/user'
import { decodeJwtPayload } from '@/utils/jwt'

export type { User }

export const useUser = () => {
  const context = useContext(UserContext)

  if (!context) {
    throw new Error('useUser must be used within a UserProvider')
  }

  return context
}

function isAccessExpired(accessToken: string): boolean {
  const payload = decodeJwtPayload(accessToken)
  const exp = payload?.exp
  if (typeof exp !== 'number') return false
  return exp * 1000 <= Date.now()
}

/** Hidrata o user do localStorage (preenchido por /login ou /refresh). Sem auth-user. */
export const useUserQuery = () => {
  const context = useContext(UserContext)

  if (!context) {
    throw new Error('useUser must be used within a UserProvider')
  }

  const { setUser } = context

  return useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const accessToken = localStorage.getItem('accessToken')
      // Access inválido/ausente → UI deslogada; mantém user no storage pro /refresh reaproveitar o name
      if (!accessToken || isAccessExpired(accessToken)) {
        localStorage.removeItem('accessToken')
        setUser(null)
        return null
      }

      const user = readStoredUser()
      if (user) {
        setUser(user)
        if (user.userId) {
          localStorage.setItem('user_id', user.userId)
        }
      }
      return user
    },
    retry: false,
    staleTime: 1000 * 60 * 5
  })
}
