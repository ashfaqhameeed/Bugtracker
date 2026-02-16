"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { getBugById, updateBugStatus, reopenBug, type Bug } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { StatusBadge, PriorityBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  ArrowLeft,
  Loader2,
  Calendar,
  User,
  AlertTriangle,
  RotateCcw,
  Image as ImageIcon,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"

export default function BugDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const { hasRole } = useAuth()
  const [bug, setBug] = useState<Bug | null>(null)
  const [loading, setLoading] = useState(true)

  const bugId = Number(params.id)

  useEffect(() => {
    async function fetchBug() {
      const result = await getBugById(bugId)
      if (result.error) {
        toast.error(result.error)
        // Demo fallback
        setBug({
          id: bugId,
          title: "Login page crashes on mobile Safari",
          description:
            "When users attempt to log in using Safari on iOS 16+, the page crashes after entering credentials and tapping the submit button. The crash appears to be related to a JavaScript memory leak in the form validation library. Steps to reproduce: 1) Open the app in Safari on iPhone, 2) Navigate to login page, 3) Enter valid credentials, 4) Tap Sign In button. Expected: User should be logged in. Actual: Page becomes unresponsive and crashes.",
          priority: "High",
          severity: "Critical",
          status: "Open",
          deadline: "2026-03-01",
          screenshot: undefined,
          reopen_count: 0,
          escalated: false,
          assigned_to: "dev_john",
          created_by: "tester_alice",
          created_at: "2026-02-10T14:30:00Z",
          updated_at: "2026-02-12T09:15:00Z",
        })
      } else if (result.data) {
        setBug(result.data)
      }
      setLoading(false)
    }
    fetchBug()
  }, [bugId])

  async function handleStatusUpdate(newStatus: string) {
    const result = await updateBugStatus(bugId, newStatus)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success(`Status updated to ${newStatus}`)
      setBug((prev) => (prev ? { ...prev, status: newStatus } : prev))
    }
  }

  async function handleReopen() {
    const result = await reopenBug(bugId)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Bug reopened")
      setBug((prev) =>
        prev
          ? { ...prev, status: "Reopened", reopen_count: prev.reopen_count + 1 }
          : prev
      )
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!bug) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Bug not found.</p>
        <Button variant="outline" onClick={() => router.push("/dashboard/bugs")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Bug List
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 w-fit"
            onClick={() => router.push("/dashboard/bugs")}
          >
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back to Bug List
          </Button>
          <h1 className="text-2xl font-bold tracking-tight text-balance">
            <span className="mr-2 font-mono text-muted-foreground">#{bug.id}</span>
            {bug.title}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {hasRole(["Developer", "Admin"]) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  Update Status
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleStatusUpdate("In Progress")}>
                  In Progress
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleStatusUpdate("Resolved")}>
                  Resolved
                </DropdownMenuItem>
                {hasRole("Admin") && (
                  <DropdownMenuItem onClick={() => handleStatusUpdate("Closed")}>
                    Closed
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {hasRole(["Tester", "Admin"]) && bug.status === "Resolved" && (
            <Button variant="outline" size="sm" onClick={handleReopen}>
              <RotateCcw className="mr-1 h-4 w-4" />
              Reopen
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {bug.description || "No description provided."}
              </p>
            </CardContent>
          </Card>

          {/* Screenshot */}
          {bug.screenshot && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" />
                  Screenshot
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bug.screenshot}
                  alt={`Screenshot for bug #${bug.id}`}
                  className="max-w-full rounded-md border"
                />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar Details */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                <StatusBadge status={bug.status} />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Priority</span>
                <PriorityBadge priority={bug.priority} />
              </div>
              {bug.severity && (
                <>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Severity</span>
                    <span className="text-sm font-medium">{bug.severity}</span>
                  </div>
                </>
              )}
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Assigned To</span>
                <div className="flex items-center gap-1 text-sm">
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  {bug.assigned_to || "Unassigned"}
                </div>
              </div>
              {bug.deadline && (
                <>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Deadline</span>
                    <div className="flex items-center gap-1 text-sm">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      {new Date(bug.deadline).toLocaleDateString()}
                    </div>
                  </div>
                </>
              )}
              {bug.created_by && (
                <>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Created By</span>
                    <span className="text-sm">{bug.created_by}</span>
                  </div>
                </>
              )}
              {bug.created_at && (
                <>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Created</span>
                    <span className="text-sm">
                      {new Date(bug.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Flags */}
          {(bug.escalated || bug.reopen_count > 0) && (
            <Card>
              <CardHeader>
                <CardTitle>Flags</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {bug.escalated && (
                  <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                    <div>
                      <p className="text-sm font-medium text-destructive">Escalated</p>
                      <p className="text-xs text-muted-foreground">
                        This bug has been escalated for immediate attention.
                      </p>
                    </div>
                  </div>
                )}
                {bug.reopen_count > 0 && (
                  <div className="flex items-center gap-2 rounded-md bg-[hsl(38,92%,50%)]/10 p-3">
                    <RotateCcw className="h-5 w-5 text-[hsl(38,92%,50%)]" />
                    <div>
                      <p className="text-sm font-medium text-[hsl(38,92%,50%)]">
                        Reopened {bug.reopen_count} time{bug.reopen_count !== 1 ? "s" : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        This bug has been reopened after being resolved.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
