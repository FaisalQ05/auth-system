// PublicRoute.tsx

import { Navigate, Outlet } from "react-router-dom"

import { useAuthStore } from "@/shared/store/auth.store"

export const PublicRoute = () => {
  const user = useAuthStore((s) => s.user)

  console.log("PublicRoute", user)

  if (user?.role) {
    console.log("Already logged in as", user.role)
    return <Navigate replace to={"/dashboard"} />
  }

  return <Outlet />
}
