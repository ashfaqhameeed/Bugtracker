"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { getBugs, type Bug, updateBugStatus, reopenBug } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { StatusBadge, PriorityBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
  RotateCcw,
  Eye,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"

const STATUSES = ["All", "Open", "Assigned", "In Progress", "Resolved", "Closed", "Reopened", "Escalated"]
const PRIORITIES = ["All", "Low", "Medium", "High"]
const PAGE_LIMIT = 8

export default function BugListPage() {
  const { hasRole } = useAuth()
  const [bugs, setBugs] = useState<Bug[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("All")
  const [priorityFilter, setPriorityFilter] = useState("All")

  const fetchBugs = useCallback(async () => {
    setLoading(true)
    const result = await getBugs({
      page,
      limit: PAGE_LIMIT,
      status: statusFilter !== "All" ? statusFilter : undefined,
      priority: priorityFilter !== "All" ? priorityFilter : undefined,
      search: search || undefined,
    })
    if (result.error) {
      toast.error(result.error)
      // Show demo data if API is not connected
      setBugs(DEMO_BUGS)
      setTotalPages(1)
    } else if (result.data) {
      setBugs(result.data.bugs)
      setTotalPages(result.data.pages)
    }
    setLoading(false)
  }, [page, statusFilter, priorityFilter, search])

  useEffect(() => {
    fetchBugs()
  }, [fetchBugs])

  async function handleStatusUpdate(bugId: number, newStatus: string) {
    const result = await updateBugStatus(bugId, newStatus)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success(`Status updated to ${newStatus}`)
      fetchBugs()
    }
  }

  async function handleReopen(bugId: number) {
    const result = await reopenBug(bugId)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Bug reopened successfully")
      fetchBugs()
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-balance">Bug List</h1>
        <p className="text-sm text-muted-foreground">
          Browse, search, and filter all reported bugs
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search bugs..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                className="pl-9"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={priorityFilter}
              onValueChange={(v) => {
                setPriorityFilter(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Bug Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Bugs {!loading && `(${bugs.length})`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : bugs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Search className="mb-2 h-8 w-8" />
              <p>No bugs found matching your filters.</p>
            </div>
          ) : (
            <div className="overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">ID</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead className="hidden md:table-cell">Assigned To</TableHead>
                    <TableHead className="hidden lg:table-cell">Flags</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bugs.map((bug) => (
                    <TableRow
                      key={bug.id}
                      className={
                        bug.escalated
                          ? "bg-destructive/5 hover:bg-destructive/10"
                          : ""
                      }
                    >
                      <TableCell className="font-mono text-xs">
                        #{bug.id}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate font-medium">
                        <Link
                          href={`/dashboard/bugs/${bug.id}`}
                          className="hover:text-primary hover:underline"
                        >
                          {bug.title}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={bug.status} />
                      </TableCell>
                      <TableCell>
                        <PriorityBadge priority={bug.priority} />
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {bug.assigned_to || "Unassigned"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <div className="flex items-center gap-1">
                          {bug.escalated && (
                            <Badge variant="destructive" className="text-xs">
                              <AlertTriangle className="mr-1 h-3 w-3" />
                              Escalated
                            </Badge>
                          )}
                          {bug.reopen_count > 0 && (
                            <Badge className="bg-[hsl(38,92%,50%)] text-[hsl(0,0%,100%)] text-xs hover:bg-[hsl(38,92%,50%)]/90">
                              <RotateCcw className="mr-1 h-3 w-3" />
                              {bug.reopen_count}x
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" asChild className="h-8 w-8">
                            <Link href={`/dashboard/bugs/${bug.id}`}>
                              <Eye className="h-4 w-4" />
                              <span className="sr-only">View bug details</span>
                            </Link>
                          </Button>

                          {/* Developer: Update status */}
                          {hasRole(["Developer", "Admin"]) && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" className="h-8 text-xs">
                                  Update
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleStatusUpdate(bug.id, "In Progress")}>
                                  In Progress
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleStatusUpdate(bug.id, "Resolved")}>
                                  Resolved
                                </DropdownMenuItem>
                                {hasRole("Admin") && (
                                  <DropdownMenuItem onClick={() => handleStatusUpdate(bug.id, "Closed")}>
                                    Closed
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}

                          {/* Tester: Reopen */}
                          {hasRole(["Tester", "Admin"]) && bug.status === "Resolved" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => handleReopen(bug.id)}
                            >
                              Reopen
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between border-t pt-4">
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// Demo data for when the API is not connected
const DEMO_BUGS: Bug[] = [
  { id: 1, title: "Login page crashes on mobile Safari", description: "", priority: "High", status: "Open", reopen_count: 0, escalated: false, assigned_to: "dev_john" },
  { id: 2, title: "Dashboard chart not rendering", description: "", priority: "Medium", status: "In Progress", reopen_count: 0, escalated: false, assigned_to: "dev_sarah" },
  { id: 3, title: "File upload fails for images > 5MB", description: "", priority: "High", status: "Escalated", reopen_count: 1, escalated: true, assigned_to: "dev_john" },
  { id: 4, title: "Search filters reset on page change", description: "", priority: "Low", status: "Resolved", reopen_count: 0, escalated: false, assigned_to: "dev_sarah" },
  { id: 5, title: "User registration email not sent", description: "", priority: "High", status: "Open", reopen_count: 2, escalated: false, assigned_to: undefined },
  { id: 6, title: "Pagination shows wrong total count", description: "", priority: "Medium", status: "Closed", reopen_count: 0, escalated: false, assigned_to: "dev_mike" },
  { id: 7, title: "API timeout on large dataset queries", description: "", priority: "High", status: "In Progress", reopen_count: 0, escalated: false, assigned_to: "dev_john" },
  { id: 8, title: "Dark mode toggle not persisting", description: "", priority: "Low", status: "Reopened", reopen_count: 1, escalated: false, assigned_to: "dev_mike" },
]
