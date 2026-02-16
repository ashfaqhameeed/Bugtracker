"use client"

import type { DashboardStats } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"

interface DashboardChartsProps {
  stats: DashboardStats
}

const STATUS_COLORS: Record<string, string> = {
  Open: "hsl(215, 90%, 52%)",
  Assigned: "hsl(270, 60%, 55%)",
  "In Progress": "hsl(38, 92%, 50%)",
  Resolved: "hsl(160, 60%, 45%)",
  Closed: "hsl(160, 60%, 35%)",
  Reopened: "hsl(30, 80%, 55%)",
  Escalated: "hsl(0, 72%, 51%)",
}

const PRIORITY_COLORS: Record<string, string> = {
  Low: "hsl(160, 60%, 45%)",
  Medium: "hsl(38, 92%, 50%)",
  High: "hsl(0, 72%, 51%)",
}

export function DashboardCharts({ stats }: DashboardChartsProps) {
  const statusData = Object.entries(stats.status_distribution).map(
    ([name, value]) => ({
      name,
      value,
      fill: STATUS_COLORS[name] || "hsl(220, 10%, 46%)",
    })
  )

  const priorityData = Object.entries(stats.priority_distribution).map(
    ([name, value]) => ({
      name,
      value,
      fill: PRIORITY_COLORS[name] || "hsl(220, 10%, 46%)",
    })
  )

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Status Distribution Pie Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Status Distribution</CardTitle>
          <CardDescription>
            Breakdown of bugs by current status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius)",
                    color: "hsl(var(--card-foreground))",
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Priority Distribution Bar Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Priority Distribution</CardTitle>
          <CardDescription>
            Number of bugs by priority level
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                />
                <YAxis
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius)",
                    color: "hsl(var(--card-foreground))",
                  }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
