import { Button } from "@/components/ui/button"
import { useGoogleLogin, type CodeResponse } from "@react-oauth/google"
import { useLoginWithGoogle } from "../hooks/useLoginWithGoogle"
import { useToast } from "@/shared/hooks/useToast"
import { useNavigate } from "react-router-dom"

export const LoginWithGoogleButton = () => {
  const loginWithGoogle = useLoginWithGoogle()
  const navigate = useNavigate()
  const { addToast } = useToast()

  const handleGoogleSuccess = async (authResult: CodeResponse) => {
    try {
      await loginWithGoogle.mutateAsync({
        code: authResult.code,
      })

      addToast({ type: "success", message: "Login successful" })

      navigate("/", { replace: true })
    } catch (error) {
      console.error("Error logging in with Google", error)
    }
  }

  const googleLogin = useGoogleLogin({
    flow: "auth-code",
    onSuccess: handleGoogleSuccess,
    onError: (error) => {
      console.error(error)
    },
  })

  const isLoading = loginWithGoogle.isPending

  return (
    <Button
      className="w-full"
      variant="outline"
      onClick={() => googleLogin()}
      disabled={isLoading}
    >
      {isLoading ? "Signing in..." : "Login with Google"}
    </Button>
  )
}
