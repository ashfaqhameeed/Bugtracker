"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { resendResetOtpAPI, verifyResetOtpAPI } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Bug, Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function ForgotPasswordVerifyPage() {
  const [otp, setOtp] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get("email") || ""

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email) {
      toast.error("Email is missing. Please restart the flow.")
      return
    }
    if (!otp) {
      toast.error("Please enter the OTP.")
      return
    }
    setLoading(true)
    const result = await verifyResetOtpAPI(email, otp)
    setLoading(false)

    if (result.error) {
      toast.error(result.error)
      return
    }

    sessionStorage.setItem("bug_tracker_reset_otp", otp)
    toast.success("OTP verified. Please reset your password.")
    router.push(`/forgot-password/reset?email=${encodeURIComponent(email)}`)
  }

  async function handleResendOtp() {
    if (!email) {
      toast.error("Email is missing. Please restart the flow.")
      return
    }
    setLoading(true)
    const result = await resendResetOtpAPI(email)
    setLoading(false)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("OTP resent to your email.")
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
           <p className="text-sm text-muted-foreground">Verify OTP to reset your password</p>
         </div>

         <Card>
           <CardHeader className="text-center">
             <CardTitle className="text-xl">Verify OTP</CardTitle>
             <CardDescription>Enter the OTP sent to your email</CardDescription>
           </CardHeader>
           <CardContent>
             <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
                   required
                 />
               </div>
              <Button type="submit" className="w-full" disabled={loading}>
                 {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                 Verify OTP
               </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleResendOtp}
                disabled={loading}
              >
                Resend OTP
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
