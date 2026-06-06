import { Outlet } from "react-router-dom"
import { Sidebar } from "@/features/dashboard/layout/Sidebar"

export function DashboardLayout() {
  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-900">
      <Sidebar />

      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-white/80 px-6 backdrop-blur">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Dashboard</h2>
            <p className="text-xs text-gray-500">Manage your workspace</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-xs text-gray-500 sm:block">
              Welcome back 👋
            </div>
          </div>
        </header>

        <main className="flex-1 p-6">
          <div className="mx-auto w-full max-w-6xl space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
