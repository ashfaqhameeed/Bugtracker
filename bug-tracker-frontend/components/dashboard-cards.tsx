"use client"

import type { DashboardStats } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Bug,
  CircleDot,
  CheckCircle2,
  AlertTriangle,
  ArrowUpCircle,
  RotateCcw,
} from "lucide-react"

interface DashboardCardsProps {
  stats: DashboardStats
}

export function DashboardCards({ stats }: DashboardCardsProps) {
  const cards = [
    {
      title: "Total Bugs",
      value: stats.total_bugs,
      icon: Bug,
      color: "text-foreground",
      bgColor: "bg-muted",
    },
    {
      title: "Open Bugs",
      value: stats.open_bugs,
      icon: CircleDot,
      color: "text-[hsl(215,90%,52%)]",
      bgColor: "bg-[hsl(215,90%,52%)]/10",
    },
    {
      title: "Closed Bugs",
      value: stats.closed_bugs,
      icon: CheckCircle2,
      color: "text-[hsl(160,60%,45%)]",
      bgColor: "bg-[hsl(160,60%,45%)]/10",
    },
    {
      title: "Critical Bugs",
      value: stats.critical_bugs,
      icon: AlertTriangle,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
    },
    {
      title: "Escalated Bugs",
      value: stats.escalated_bugs,
      icon: ArrowUpCircle,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
    },
    {
      title: "Reopened Bugs",
      value: stats.reopened_bugs,
      icon: RotateCcw,
      color: "text-[hsl(38,92%,50%)]",
      bgColor: "bg-[hsl(38,92%,50%)]/10",
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {card.title}
            </CardTitle>
            <div className={`rounded-md p-1.5 ${card.bgColor}`}>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
