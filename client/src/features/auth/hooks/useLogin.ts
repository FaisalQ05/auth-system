import { useApiMutation } from "@/shared/hooks/useApiMutation"
import { useAuthStore } from "@/shared/store/auth.store"
import { post } from "@/shared/api/methods"

import type { LoginDTO, LoginResponseDTO } from "../types/login.dto"

export const useLogin = () => {
  const mutation = useApiMutation<LoginResponseDTO, LoginDTO>((body) =>
    post("/auth/local-login", body)
  )

  const mutateAsync = async (values: LoginDTO) => {
    const loginRes = await mutation.mutateAsync(values)

    if (!loginRes.success) {
      throw new Error("Login failed")
    }

    const token = loginRes.data.accessToken

    // only set token here
    useAuthStore.getState().updateAccessToken(token)

    return loginRes.data
  }

  return {
    ...mutation,
    mutateAsync,
  }
}
