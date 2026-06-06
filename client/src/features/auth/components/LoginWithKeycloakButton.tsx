import { Button } from "@/components/ui/button"

export const LoginWithKeycloakButton = () => {
  const handleLogin = () => {
    window.location.href = "http://localhost:4000/auth/keycloak/redirect"
  }

  return (
    <Button className="w-full" variant="outline" onClick={handleLogin}>
      Login with Keycloak
    </Button>
  )
}
