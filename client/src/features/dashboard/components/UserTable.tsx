import { DataTable } from "@/components/table/DataTable"
import { useGetUsers } from "../hooks/useUsers"
import { userColumns } from "../columns/user.columns"
import type { User } from "@/shared/types/user.types"

const UserTable = () => {
  const { users, isLoading } = useGetUsers()

  if (isLoading) return <div>Loading...</div>

  return <DataTable<User> data={users} columns={userColumns} />
}

export default UserTable
