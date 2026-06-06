import LoginForm from "@/features/auth/components/LoginForm"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"

const LoginPageCustom = () => {
  const navigate = useNavigate()

  return (
    <div className="w-[20%] space-y-4">
      {/* Back button */}
      <Button
        variant="ghost"
        onClick={() => navigate("/login")}
        className="mb-2"
      >
        ← Back
      </Button>

      <LoginForm />
    </div>
  )
}

export default LoginPageCustom
