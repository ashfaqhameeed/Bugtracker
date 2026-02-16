"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { registerAPI, resendOtpAPI, verifyOtpAPI } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Bug, Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function RegisterPage() {
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState("")
  const [otp, setOtp] = useState("")
  const [step, setStep] = useState<"register" | "verify">("register")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (step === "register") {
      if (!username || !email || !password || !role) {
        toast.error("Please fill in all fields.")
        return
      }
      setLoading(true)
      const result = await registerAPI(username, email, password, role)
      setLoading(false)

      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success("OTP sent to your email. Please verify.")
        setStep("verify")
      }
      return
    }

    if (!otp) {
      toast.error("Please enter the OTP.")
      return
    }
    setLoading(true)
    const result = await verifyOtpAPI(email, otp)
    setLoading(false)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Account verified! Please sign in.")
      router.push("/login")
    }
  }

  async function handleResendOtp() {
    if (!email) {
      toast.error("Email is required to resend OTP.")
      return
    }
    setLoading(true)
    const result = await resendOtpAPI(email)
    setLoading(false)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("OTP resent to your email.")
      setStep("verify")
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2 text-primary">
            <Bug className="h-8 w-8" />
            <span className="text-2xl font-bold tracking-tight text-foreground">BugTracker</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Create a new account to get started
          </p>
        </div>

        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Create Account</CardTitle>
            <CardDescription>Fill in your details to register</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Choose a username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  disabled={step === "verify"}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  disabled={step === "verify"}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Choose a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  disabled={step === "verify"}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="role">Role</Label>
                <Select value={role} onValueChange={setRole} disabled={step === "verify"}>
                  <SelectTrigger id="role">
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Admin">Admin</SelectItem>
                    <SelectItem value="Developer">Developer</SelectItem>
                    <SelectItem value="Tester">Tester</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="otp">OTP</Label>
                <Input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  autoComplete="one-time-code"
                  maxLength={6}
                  disabled={step === "register"}
                  required={step === "verify"}
                />
                {step === "register" && (
                  <p className="text-xs text-muted-foreground">
                    Send OTP first, then enter it here to verify.
                  </p>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResendOtp}
                  disabled={loading}
                >
                  Resend OTP
                </Button>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {step === "register" ? "Create Account" : "Verify OTP"}
              </Button>
            </form>
            <div className="mt-4 text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="font-medium text-primary hover:underline">
                Sign In
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
