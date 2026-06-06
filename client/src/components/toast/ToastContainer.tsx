import { useToast } from "@/shared/hooks/useToast"

export const ToastContainer = () => {
  const { toasts, removeToast } = useToast()

  return (
    <div className="fixed top-4 right-4 z-[9999] space-y-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex min-w-[250px] items-start justify-between rounded-lg px-4 py-3 text-white shadow-lg ${
            toast.type === "success"
              ? "bg-green-600"
              : toast.type === "error"
                ? "bg-red-600"
                : toast.type === "warning"
                  ? "bg-yellow-600"
                  : "bg-blue-600"
          }`}
        >
          <div>
            {toast.title && <p className="font-semibold">{toast.title}</p>}
            <p className="text-sm">{toast.message}</p>
          </div>

          <button
            onClick={() => removeToast(toast.id)}
            className="ml-3 text-white/80 hover:text-white"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  )
}
