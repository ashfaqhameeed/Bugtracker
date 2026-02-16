/**
 * API Helper Module
 * Centralized API call handler with JWT token attachment and error handling.
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:5000"

/**
 * Get the stored JWT token from localStorage
 */
export function getToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("bug_tracker_token")
}

/**
 * Store JWT token in localStorage
 */
export function setToken(token: string): void {
  localStorage.setItem("bug_tracker_token", token)
}

/**
 * Remove JWT token from localStorage
 */
export function removeToken(): void {
  localStorage.removeItem("bug_tracker_token")
}

/**
 * Get stored user data from localStorage
 */
export function getStoredUser(): { id: number; username: string; role: string } | null {
  if (typeof window === "undefined") return null
  const data = localStorage.getItem("bug_tracker_user")
  return data ? JSON.parse(data) : null
}

/**
 * Store user data in localStorage
 */
export function setStoredUser(user: { id: number; username: string; role: string }): void {
  localStorage.setItem("bug_tracker_user", JSON.stringify(user))
}

/**
 * Remove user data from localStorage
 */
export function removeStoredUser(): void {
  localStorage.removeItem("bug_tracker_user")
}

/**
 * Core fetch wrapper with automatic JWT token attachment and error handling.
 */
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ data?: T; error?: string; status: number }> {
  const token = getToken()

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  }

  // Only set Content-Type if not FormData (for multipart/form-data uploads)
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json"
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers,
    })

    const status = response.status

    if (status === 401) {
      removeToken()
      removeStoredUser()
      if (typeof window !== "undefined") {
        window.location.href = "/login"
      }
      return { error: "Session expired. Please log in again.", status }
    }

    let data: T | undefined
    let error: string | undefined

    try {
      const json = await response.json()
      if (response.ok) {
        data = json as T
      } else {
        error = json.message || json.error || "An error occurred"
      }
    } catch {
      if (!response.ok) {
        error = `Request failed with status ${status}`
      }
    }

    return { data, error, status }
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Network error. Please check your connection.",
      status: 0,
    }
  }
}

// ========== Auth API ==========

export interface LoginResponse {
  token: string
  user: {
    id: number
    username: string
    role: string
  }
}

export async function loginAPI(identifier: string, password: string) {
  return apiFetch<LoginResponse>("/login", {
    method: "POST",
    body: JSON.stringify({ identifier, password }),
  })
}

export async function registerAPI(username: string, email: string, password: string, role: string) {
  return apiFetch<{ message: string }>("/register", {
    method: "POST",
    body: JSON.stringify({ username, email, password, role }),
  })
}

export async function verifyOtpAPI(email: string, otp: string) {
  return apiFetch<{ message: string }>("/verify-otp", {
    method: "POST",
    body: JSON.stringify({ email, otp }),
  })
}

export async function resendOtpAPI(email: string) {
  return apiFetch<{ message: string }>("/resend-otp", {
    method: "POST",
    body: JSON.stringify({ email }),
  })
}

export async function forgotPasswordAPI(identifier: string) {
  return apiFetch<{ message: string; email?: string }>("/forgot-password", {
    method: "POST",
    body: JSON.stringify({ identifier }),
  })
}

export async function resendResetOtpAPI(email: string) {
  return apiFetch<{ message: string }>("/resend-reset-otp", {
    method: "POST",
    body: JSON.stringify({ email }),
  })
}

export async function verifyResetOtpAPI(email: string, otp: string) {
  return apiFetch<{ message: string }>("/verify-reset-otp", {
    method: "POST",
    body: JSON.stringify({ email, otp }),
  })
}

export async function resetPasswordAPI(email: string, otp: string, newPassword: string) {
  return apiFetch<{ message: string }>("/reset-password", {
    method: "POST",
    body: JSON.stringify({ email, otp, new_password: newPassword }),
  })
}

// ========== Dashboard API ==========

export interface DashboardStats {
  total_bugs: number
  open_bugs: number
  closed_bugs: number
  critical_bugs: number
  escalated_bugs: number
  reopened_bugs: number
  status_distribution: Record<string, number>
  priority_distribution: Record<string, number>
}

export async function getDashboardStats() {
  return apiFetch<DashboardStats>("/dashboard/stats")
}

// ========== Bugs API ==========

export interface Bug {
  id: number
  title: string
  description: string
  priority: string
  severity?: string
  status: string
  deadline?: string
  screenshot?: string
  reopen_count: number
  escalated: boolean
  assigned_to?: string
  created_by?: string
  created_at?: string
  updated_at?: string
}

export interface BugListResponse {
  bugs: Bug[]
  total: number
  page: number
  pages: number
}

export async function getBugs(params?: {
  page?: number
  limit?: number
  status?: string
  priority?: string
  search?: string
}) {
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.set("page", String(params.page))
  if (params?.limit) searchParams.set("limit", String(params.limit))
  if (params?.status) searchParams.set("status", params.status)
  if (params?.priority) searchParams.set("priority", params.priority)
  if (params?.search) searchParams.set("search", params.search)

  const query = searchParams.toString()
  return apiFetch<BugListResponse>(`/bugs${query ? `?${query}` : ""}`)
}

export async function getBugById(id: number) {
  return apiFetch<Bug>(`/bugs/${id}`)
}

export async function createBug(formData: FormData) {
  return apiFetch<Bug>("/bugs/create", {
    method: "POST",
    body: formData,
  })
}

export async function assignBug(bugId: number, developerId: number) {
  return apiFetch<{ message: string }>(`/assign/${bugId}`, {
    method: "PUT",
    body: JSON.stringify({ developer_id: developerId }),
  })
}

export async function updateBugStatus(bugId: number, status: string) {
  return apiFetch<{ message: string }>(`/update_status/${bugId}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  })
}

export async function reopenBug(bugId: number) {
  return apiFetch<{ message: string }>(`/reopen/${bugId}`, {
    method: "PUT",
  })
}

// ========== Users API ==========

export interface User {
  id: number
  username: string
  role: string
}

export async function getDevelopers() {
  return apiFetch<User[]>("/users/developers")
}
