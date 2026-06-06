import { useApiMutation } from "@/shared/hooks/useApiMutation"
import { post } from "@/shared/api/methods"

import type { ApiResponse } from "@/shared/types/api/api.types"
import type { GoogleLoginDTO, GoogleLoginResponseDTO } from "../types/login.dto"
import { useAuthStore } from "@/shared/store/auth.store"

export const useLoginWithGoogle = () => {
  const mutation = useApiMutation<GoogleLoginResponseDTO, GoogleLoginDTO>(
    (body) =>
      post<ApiResponse<GoogleLoginResponseDTO>, GoogleLoginDTO>(
        "/auth/google-login",
        body
      )
  )

  const mutateAsync = async (values: GoogleLoginDTO) => {
    const res = await mutation.mutateAsync(values)

    if (!res.success) {
      throw new Error("Login failed")
    }
    const token = res.data.accessToken
    // only set token here
    useAuthStore.getState().updateAccessToken(token)

    return res.data
  }

  return {
    ...mutation,
    mutateAsync,
  }
}
