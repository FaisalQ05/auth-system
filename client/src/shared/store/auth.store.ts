import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { Role } from "../types/user.types"

type UserRole = Role | null

interface User {
  id: string
  role: UserRole
  email: string
  name?: string
  provider: string
}

interface AuthState {
  token: string | null
  user: User | null

  initialized: boolean

  setAuth: (token: string, user: User) => void
  setUser: (user: User) => void
  setInitialized: (value: boolean) => void

  updateAccessToken: (token: string) => void

  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,

      initialized: false,

      setAuth: (token, user) =>
        set({
          token,
          user,
        }),

      setUser: (user) =>
        set({
          user,
        }),

      setInitialized: (value) =>
        set({
          initialized: value,
        }),

      logout: () =>
        set({
          token: null,
          user: null,
          initialized: false,
        }),

      updateAccessToken: (token) =>
        set({
          token,
        }),
    }),
    {
      name: "auth-store",
    }
  )
)
