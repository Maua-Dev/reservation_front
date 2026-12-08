import { useEffect, useRef } from 'react'
import { useMsal } from '@azure/msal-react'
import { useNavigate } from 'react-router-dom'
import { loginRequest } from '../auth/auth-config'
import { useUser } from '../hooks/use-user'
import { UserService } from '@/services/user-service'
import { toast } from 'react-toastify'

/**
 * redirectUri do MSAL é '/'. Depois do loginRedirect a app volta na home —
 * troca id_token → /login da API e manda pro destino certo.
 */
export function MsalRedirectHandler() {
  const { instance } = useMsal()
  const navigate = useNavigate()
  const { setUser } = useUser()
  const handled = useRef(false)

  useEffect(() => {
    if (handled.current) return
    handled.current = true

    ;(async () => {
      try {
        const result = await instance.handleRedirectPromise()
        if (!result?.account) return

        instance.setActiveAccount(result.account)
        const { idToken } = await instance.acquireTokenSilent({
          ...loginRequest,
          account: result.account
        })
        if (!idToken) {
          throw new Error('MSAL não retornou id_token')
        }

        const { user } = await UserService.login(idToken)
        setUser(user)
        navigate(user.role === 'ADMIN' ? '/admin-home' : '/', { replace: true })
      } catch (error) {
        console.error('[LOGIN] Erro no retorno do Microsoft:', error)
        toast.error('Não foi possível entrar. Tente novamente.')
        navigate('/login', { replace: true })
      }
    })()
  }, [instance, navigate, setUser])

  return null
}
