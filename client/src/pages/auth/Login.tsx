import { LoginWithEmailButton } from "@/features/auth/components/LoginWithEmailButton"
import { LoginWithGoogleButton } from "@/features/auth/components/LoginWithGoogleButton"
import { LoginWithKeycloakButton } from "@/features/auth/components/LoginWithKeycloakButton"

const Login = () => {
  return (
    <div className="w-full max-w-sm space-y-4">
      <h1 className="text-center text-xl font-semibold">Login</h1>

      <LoginWithEmailButton />
      <LoginWithGoogleButton />
      <LoginWithKeycloakButton />
    </div>
  )
}

export default Login
