import { useApiMutation } from "@/shared/hooks/useApiMutation"
import { post } from "@/shared/api/methods"
import type { ApiResponse } from "@/shared/types/api/api.types"
import type { LogoutResponseDTO } from "../types/logout.dto"

export const useLogout = () => {
  const mutation = useApiMutation<LogoutResponseDTO, void>(() =>
    post<ApiResponse<LogoutResponseDTO>>("/auth/logout")
  )

  const mutateAsync = async () => {
    const res = await mutation.mutateAsync()

    if (!res.success) {
      throw new Error("Logout failed")
    }

    return res
  }

  return {
    ...mutation,
    mutateAsync,
  }
}
