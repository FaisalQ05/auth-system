import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"

import { ProtectedRoute } from "./ProtectedRoute"
import { RoleRoute } from "./RoleRoute"

import { DashboardLayout } from "../layouts/DashboardLayout"
// import AdminDashboard from "@/pages/dashboard/AdminDashboard"

import AuthLayout from "../layouts/AuthLayout"
import Login from "@/pages/auth/Login"
import LoginPageCustom from "@/pages/auth/LoginPageCustom"
import AuthInitializer from "@/features/auth/components/AuthInitializer"
import { PublicRoute } from "./PublicRoute"
import Home from "@/pages/dashboard/Home"
import User from "@/pages/dashboard/User"
import Logs from "@/pages/dashboard/Logs"
import KeycloakCallback from "@/pages/auth/KeycloakCallback"
// import Unauthorized from "@/pages/auth/Unauthorized"

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthInitializer />}>
          {/* PUBLIC */}
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<AuthLayout />}>
              <Route index element={<Login />} />
              <Route path="email" element={<LoginPageCustom />} />
            </Route>
          </Route>

          <Route
            path="/auth/keycloak/callback"
            element={<KeycloakCallback />}
          />

          {/* PRIVATE */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              {/* DEFAULT DASHBOARD */}
              <Route path="/dashboard" element={<Home />} />

              {/* ADMIN + SHARED ADMIN PAGES */}
              <Route element={<RoleRoute allowed={["ADMIN"]} />}>
                <Route path="/dashboard/logs" element={<Logs />} />
              </Route>
              <Route element={<RoleRoute allowed={["ADMIN", "MANAGER"]} />}>
                <Route path="/dashboard/users" element={<User />} />
              </Route>

              {/* MANAGER PAGES */}
            </Route>
          </Route>
          {/* <Route path="/unauthorized" element={<Unauthorized />} /> */}
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
