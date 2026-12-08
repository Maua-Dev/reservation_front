import { useContext, useEffect } from 'react'
import { UserContext } from '../contexts/user-context'
import { readStoredUser } from '@/services/user-service'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { User } from '@/app/types/user'
import { isAccessExpired } from '@/utils/jwt'

export type { User }

export const useUser = () => {
  const context = useContext(UserContext)

  if (!context) {
    throw new Error('useUser must be used within a UserProvider')
  }

  return context
}

/** Hidrata / sincroniza o user do localStorage (preenchido por /login ou /refresh). */
export const useUserQuery = () => {
  const context = useContext(UserContext)
  const queryClient = useQueryClient()

  if (!context) {
    throw new Error('useUser must be used within a UserProvider')
  }

  const { setUser } = context

  useEffect(() => {
    const onSessionChanged = () => {
      void queryClient.invalidateQueries({ queryKey: ['user'] })
    }
    window.addEventListener('auth-session-changed', onSessionChanged)
    return () => {
      window.removeEventListener('auth-session-changed', onSessionChanged)
    }
  }, [queryClient])

  return useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const accessToken = localStorage.getItem('accessToken')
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
