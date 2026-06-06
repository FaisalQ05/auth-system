import { useEffect } from "react"
import { Outlet } from "react-router-dom"

import { useAuthStore } from "@/shared/store/auth.store"
import { useGetMe } from "@/features/auth/hooks/useGetMe"

const AuthInitializer = () => {
  const token = useAuthStore((s) => s.token)
  const setUser = useAuthStore((s) => s.setUser)

  const initialized = useAuthStore((s) => s.initialized)
  const setInitialized = useAuthStore((s) => s.setInitialized)
  const logout = useAuthStore((s) => s.logout)

  const { mutateAsync: getMe } = useGetMe()

  useEffect(() => {
    const init = async () => {
      console.log({ token, initialized })

      try {
        if (!token) {
          setInitialized(true)
          return
        }

        console.log("Calling me API...")

        const me = await getMe()

        if (me) {
          setUser(me)
        }
      } catch (err) {
        console.error(err)
        logout()
      } finally {
        setInitialized(true)
      }
    }

    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  if (!initialized) {
    return <div>Loading...</div>
  }

  return <Outlet />
}

export default AuthInitializer
