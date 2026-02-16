"use client"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const STATUS_STYLES: Record<string, string> = {
  Open: "bg-[hsl(215,90%,52%)] text-[hsl(0,0%,100%)] hover:bg-[hsl(215,90%,52%)]/90",
  Assigned: "bg-[hsl(270,60%,55%)] text-[hsl(0,0%,100%)] hover:bg-[hsl(270,60%,55%)]/90",
  "In Progress": "bg-[hsl(38,92%,50%)] text-[hsl(0,0%,100%)] hover:bg-[hsl(38,92%,50%)]/90",
  Resolved: "bg-[hsl(160,60%,45%)] text-[hsl(0,0%,100%)] hover:bg-[hsl(160,60%,45%)]/90",
  Closed: "bg-[hsl(160,60%,35%)] text-[hsl(0,0%,100%)] hover:bg-[hsl(160,60%,35%)]/90",
  Reopened: "bg-[hsl(30,80%,55%)] text-[hsl(0,0%,100%)] hover:bg-[hsl(30,80%,55%)]/90",
  Escalated: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
}

const PRIORITY_STYLES: Record<string, string> = {
  Low: "bg-[hsl(160,60%,45%)] text-[hsl(0,0%,100%)] hover:bg-[hsl(160,60%,45%)]/90",
  Medium: "bg-[hsl(38,92%,50%)] text-[hsl(0,0%,100%)] hover:bg-[hsl(38,92%,50%)]/90",
  High: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge className={cn("text-xs", STATUS_STYLES[status] || "bg-muted text-muted-foreground")}>
      {status}
    </Badge>
  )
}

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <Badge className={cn("text-xs", PRIORITY_STYLES[priority] || "bg-muted text-muted-foreground")}>
      {priority}
    </Badge>
  )
}
