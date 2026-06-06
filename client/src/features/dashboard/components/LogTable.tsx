import { DataTable } from "@/components/table/DataTable"
import { useLoginLogs } from "../hooks/useLogs"
import type { LoginLog } from "@/shared/types/login-log.types"
import { logColumns } from "../columns/log.columns"

const LogTable = () => {
  const { logs, isLoading } = useLoginLogs()

  if (isLoading) return <div>Loading...</div>

  return <DataTable<LoginLog> data={logs} columns={logColumns} />
}

export default LogTable
