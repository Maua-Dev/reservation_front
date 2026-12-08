import { createContext, ReactNode, useState } from 'react'
import { User } from '@/app/types/user'
import { readStoredUser } from '@/services/user-service'
import { isAccessExpired } from '@/utils/jwt'

type UserContextType = {
  user: User | null
  setUser: React.Dispatch<React.SetStateAction<User | null>>
}

export const UserContext = createContext<UserContextType | undefined>(undefined)

function readSessionUser(): User | null {
  const accessToken = localStorage.getItem('accessToken')
  if (!accessToken || isAccessExpired(accessToken)) {
    return null
  }
  return readStoredUser()
}

export const UserProvider = ({ children }: { children: ReactNode }) => {
  // Reidrata do localStorage no primeiro render — sem isso o reload “desloga” a UI
  const [user, setUser] = useState<User | null>(() => readSessionUser())

  return (
    <UserContext.Provider value={{ user, setUser }}>
      {children}
    </UserContext.Provider>
  )
}
