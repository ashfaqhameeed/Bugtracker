"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { assignBug, getDevelopers, getBugs, type User, type Bug } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, UserCog, ShieldAlert } from "lucide-react"
import { toast } from "sonner"

export default function AssignBugPage() {
  const router = useRouter()
  const { hasRole } = useAuth()
  const [loading, setLoading] = useState(false)
  const [developers, setDevelopers] = useState<User[]>([])
  const [bugs, setBugs] = useState<Bug[]>([])
  const [selectedBug, setSelectedBug] = useState("")
  const [selectedDeveloper, setSelectedDeveloper] = useState("")
  const [fetching, setFetching] = useState(true)

  useEffect(() => {
    async function fetchData() {
      const [devResult, bugResult] = await Promise.all([
        getDevelopers(),
        getBugs({ limit: 100 }),
      ])

      if (devResult.data) {
        setDevelopers(devResult.data as User[])
      } else {
        // Demo fallback
        setDevelopers([
          { id: 1, username: "dev_john", role: "Developer" },
          { id: 2, username: "dev_sarah", role: "Developer" },
          { id: 3, username: "dev_mike", role: "Developer" },
        ])
      }

      if (bugResult.data) {
        setBugs(bugResult.data.bugs)
      } else {
        // Demo fallback
        setBugs([
          { id: 1, title: "Login page crashes on mobile Safari", description: "", priority: "High", status: "Open", reopen_count: 0, escalated: false },
          { id: 2, title: "Dashboard chart not rendering", description: "", priority: "Medium", status: "Open", reopen_count: 0, escalated: false },
          { id: 5, title: "User registration email not sent", description: "", priority: "High", status: "Open", reopen_count: 0, escalated: false },
        ])
      }

      setFetching(false)
    }
    fetchData()
  }, [])

  // Admin-only guard
  if (!hasRole("Admin")) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <div className="rounded-full bg-destructive/10 p-4">
          <ShieldAlert className="h-8 w-8 text-destructive" />
        </div>
        <div className="text-center">
          <h2 className="text-xl font-bold">Access Denied</h2>
          <p className="text-sm text-muted-foreground">
            Only admins can assign bugs to developers.
          </p>
        </div>
        <Button variant="outline" onClick={() => router.push("/dashboard")}>
          Go to Dashboard
        </Button>
      </div>
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedBug || !selectedDeveloper) {
      toast.error("Please select both a bug and a developer.")
      return
    }

    setLoading(true)
    const result = await assignBug(Number(selectedBug), Number(selectedDeveloper))
    setLoading(false)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Bug assigned successfully!")
      setSelectedBug("")
      setSelectedDeveloper("")
    }
  }

  if (fetching) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-balance">Assign Bug</h1>
        <p className="text-sm text-muted-foreground">
          Assign a bug to a developer for resolution
        </p>
      </div>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5" />
            Assignment Form
          </CardTitle>
          <CardDescription>
            Select a bug and assign it to a developer.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* Bug Selection */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="bug">
                Bug <span className="text-destructive">*</span>
              </Label>
              <Select value={selectedBug} onValueChange={setSelectedBug}>
                <SelectTrigger id="bug">
                  <SelectValue placeholder="Select a bug" />
                </SelectTrigger>
                <SelectContent>
                  {bugs.map((bug) => (
                    <SelectItem key={bug.id} value={String(bug.id)}>
                      #{bug.id} - {bug.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Developer Selection */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="developer">
                Developer <span className="text-destructive">*</span>
              </Label>
              <Select value={selectedDeveloper} onValueChange={setSelectedDeveloper}>
                <SelectTrigger id="developer">
                  <SelectValue placeholder="Select a developer" />
                </SelectTrigger>
                <SelectContent>
                  {developers.map((dev) => (
                    <SelectItem key={dev.id} value={String(dev.id)}>
                      {dev.username}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Assign Bug
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/bugs")}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
