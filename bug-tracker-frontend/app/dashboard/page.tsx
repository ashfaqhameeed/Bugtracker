"use client"

import { useEffect, useState } from "react"
import { getDashboardStats, type DashboardStats } from "@/lib/api"
import { DashboardCards } from "@/components/dashboard-cards"
import { DashboardCharts } from "@/components/dashboard-charts"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchStats() {
      const result = await getDashboardStats()
      if (result.error) {
        toast.error(result.error)
        setError(result.error)
      } else if (result.data) {
        setStats(result.data)
      }
      setLoading(false)
    }
    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm text-muted-foreground">
          {error || "No dashboard data available."}
        </p>
        <p className="text-xs text-muted-foreground">
          Make sure the backend is running and you are logged in.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-balance">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview of bug tracking statistics and analytics
        </p>
      </div>
      <DashboardCards stats={stats} />
      <DashboardCharts stats={stats} />
    </div>
  )
}
