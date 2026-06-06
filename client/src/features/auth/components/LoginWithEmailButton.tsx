import { Button } from "@/components/ui/button"
import { useNavigate } from "react-router-dom"

export const LoginWithEmailButton = () => {
  const navigate = useNavigate()

  return (
    <Button className="w-full" onClick={() => navigate("/login/email")}>
      Login with Email & Password
    </Button>
  )
}
