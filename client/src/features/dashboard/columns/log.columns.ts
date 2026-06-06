import type { LoginLog } from "@/shared/types/login-log.types"
import { type ColumnDef } from "@tanstack/react-table"

export const logColumns: ColumnDef<LoginLog, unknown>[] = [
  {
    accessorKey: "email",
    header: "Email",
  },
  {
    accessorKey: "provider",
    header: "Provider",
  },
  {
    accessorKey: "ipAddress",
    header: "IP Address",
  },
  {
    accessorKey: "success",
    header: "Status",
    cell: ({ getValue }) => {
      const value = getValue<boolean>()
      return value ? "Success" : "Failed"
    },
  },
  {
    accessorKey: "loginAt",
    header: "Login At",
    cell: ({ getValue }) => {
      const value = getValue<string>()
      return new Date(value).toLocaleString()
    },
  },
]
