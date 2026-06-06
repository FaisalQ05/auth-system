import { useAuthStore } from "@/shared/store/auth.store"
import { Navigate, Outlet } from "react-router-dom"

export function ProtectedRoute() {
  const token = useAuthStore((s) => s.token)

  console.log("ProtectedRoute", token)

  if (!token) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
