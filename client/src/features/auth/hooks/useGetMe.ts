import { get } from "@/shared/api/methods"
import { useAuthStore } from "@/shared/store/auth.store"

import type { ApiResponse } from "@/shared/types/api/api.types"
import type { GetMeResponseDTO } from "../types/login.dto"

let meRequestPromise: Promise<GetMeResponseDTO> | null = null

export const useGetMe = () => {
  const mutateAsync = async (): Promise<GetMeResponseDTO | undefined> => {
    const state = useAuthStore.getState()

    if (!state.token) return

    if (meRequestPromise) {
      return meRequestPromise
    }

    meRequestPromise = (async () => {
      const res = await get<ApiResponse<GetMeResponseDTO>>("/auth/me")

      if (!res.success) {
        throw new Error("Failed to fetch user info")
      }

      return res.data
    })()

    try {
      const data = await meRequestPromise

      const latest = useAuthStore.getState()

      if (!latest.token) return

      latest.setUser(data)

      return data
    } finally {
      meRequestPromise = null
    }
  }

  return { mutateAsync }
}
