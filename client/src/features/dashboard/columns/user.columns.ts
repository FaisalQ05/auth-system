import type { User } from "@/shared/types/user.types"
import { type ColumnDef } from "@tanstack/react-table"

export const userColumns: ColumnDef<User, unknown>[] = [
  {
    accessorKey: "name",
    header: "Name",
  },
  {
    accessorKey: "email",
    header: "Email",
  },
  {
    accessorKey: "role",
    header: "Role",
  },
  {
    accessorKey: "provider",
    header: "Provider",
  },
  {
    accessorKey: "createdAt",
    header: "Created At",
    cell: ({ getValue }) => {
      const value = getValue<string>()
      return new Date(value).toLocaleDateString()
    },
  },
]
