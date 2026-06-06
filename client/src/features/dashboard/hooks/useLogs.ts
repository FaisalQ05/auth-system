import { useApiQuery } from "@/shared/hooks"
import type { LoginLog } from "@/shared/types/login-log.types"

export const useLoginLogs = () => {
  const query = useApiQuery<LoginLog[]>(["logs"], "/audit/login-logs")

  if (query.data && !query.data.success) {
    throw new Error(query.data.message)
  }

  const logs = query.data && query.data.success ? query.data.data : []

  return {
    ...query,
    logs, // ✅ separate field
  }
}
