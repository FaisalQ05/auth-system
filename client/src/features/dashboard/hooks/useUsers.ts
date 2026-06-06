import { useApiQuery } from "@/shared/hooks"

import type { User } from "@/shared/types/user.types"

export const useGetUsers = () => {
  const query = useApiQuery<User[]>(["users"], "/users")

  if (query.data && !query.data.success) {
    throw new Error(query.data.message)
  }

  const users = query.data && query.data.success ? query.data.data : []

  return {
    ...query,
    users, // ✅ separate field
  }
}
