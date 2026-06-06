import { useAuthStore } from "@/shared/store/auth.store"
import type { Role } from "@/shared/types/user.types"
import { Navigate, Outlet } from "react-router-dom"

export function RoleRoute({ allowed }: { allowed: Role[] }) {
  const user = useAuthStore((s) => s.user)

  if (!user) return <Navigate to="/login" replace />

  if (!allowed.includes(user.role as Role)) {
    return <Navigate to="/unauthorized" replace />
  }

  return <Outlet />
}
