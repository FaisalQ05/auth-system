import { useForm } from "react-hook-form"
import { useLogin } from "../hooks/useLogin"
import { type LoginFormType, LoginSchema } from "../schemas/login.schema"
import { AppForm } from "@/components/form/Form"
import { FormField } from "@/components/form/FormField"
import { FormInput } from "@/components/form/FormInput"
import { Button } from "@/components/ui/button"
import { zodResolver } from "@hookform/resolvers/zod"
import { isApiError } from "@/shared/utils/type-guards"
import { useToast } from "@/shared/hooks/useToast"

// import { useNavigate } from "react-router-dom"

const LoginForm = () => {
  // const navigate = useNavigate()

  const login = useLogin()
  const { addToast } = useToast()

  const methods = useForm<LoginFormType>({
    resolver: zodResolver(LoginSchema),
    defaultValues: {
      password: "",
      email: "",
    },
  })

  const onSubmit = async (values: LoginFormType) => {
    try {
      await login.mutateAsync(values)
      addToast({ type: "success", message: "Login successful" })
      // navigate("/", { replace: true })
    } catch (error) {
      if (isApiError(error)) {
        addToast({ type: "error", message: error.message })
        console.log({ error: error })
      }
    }
  }

  return (
    <AppForm<LoginFormType> methods={methods} onSubmit={onSubmit}>
      <div className="space-y-5">
        {/* Username */}
        <FormField<LoginFormType> name="email" label="Email">
          <FormInput<LoginFormType>
            name="email"
            placeholder="Enter your email"
          />
        </FormField>

        {/* Password */}
        <FormField<LoginFormType> name="password" label="Password">
          <FormInput<LoginFormType>
            name="password"
            placeholder="Enter your password"
            type="password"
          />
        </FormField>

        {/* Button */}
        <Button
          type="submit"
          className="w-full rounded-lg bg-blue-600 py-5.5 text-white transition-all duration-200 hover:bg-blue-700"
        >
          {login.isPending ? "Logging in..." : "Login"}
        </Button>
      </div>
    </AppForm>
  )
}

export default LoginForm
