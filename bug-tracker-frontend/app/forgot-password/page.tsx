"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { forgotPasswordAPI } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Bug, Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!identifier) {
      toast.error("Please enter your username or email.")
      return
    }
    setLoading(true)
    const result = await forgotPasswordAPI(identifier)
    setLoading(false)

    if (result.error) {
      toast.error(result.error)
      return
    }

    const email = result.data?.email
    if (!email) {
      toast.error("Unable to continue. Email not found.")
      return
    }

    toast.success("OTP sent to your email.")
    router.push(`/forgot-password/verify?email=${encodeURIComponent(email)}`)
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2 text-primary">
            <Bug className="h-8 w-8" />
            <span className="text-2xl font-bold tracking-tight text-foreground">BugTracker</span>
          </div>
          <p className="text-sm text-muted-foreground">Reset your password with OTP</p>
        </div>

        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Forgot Password</CardTitle>
            <CardDescription>Enter your username or email to receive an OTP</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="identifier">Username or Email</Label>
                <Input
                  id="identifier"
                  type="text"
                  placeholder="Enter your username or email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send OTP
              </Button>
            </form>
            <div className="mt-4 text-center text-sm text-muted-foreground">
              <Link href="/login" className="font-medium text-primary hover:underline">
                Back to Login
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
