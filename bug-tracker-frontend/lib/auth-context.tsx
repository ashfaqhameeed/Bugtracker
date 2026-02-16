"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import {
  getToken,
  setToken,
  removeToken,
  getStoredUser,
  setStoredUser,
  removeStoredUser,
  loginAPI,
  type LoginResponse,
} from "@/lib/api"

export type UserRole = "Admin" | "Developer" | "Tester"

export interface AuthUser {
  id: number
  username: string
  role: UserRole
}

interface AuthContextType {
  user: AuthUser | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<{ error?: string }>
  logout: () => void
  /** Check if user has a specific role */
  hasRole: (role: UserRole | UserRole[]) => boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // On mount, check for existing token and user data
  useEffect(() => {
    const token = getToken()
    const storedUser = getStoredUser()
    if (token && storedUser) {
      setUser(storedUser as AuthUser)
    }
    setIsLoading(false)
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const result = await loginAPI(username, password)
    if (result.error) {
      return { error: result.error }
    }
    if (result.data) {
      const { token, user: userData } = result.data as LoginResponse
      setToken(token)
      const authUser: AuthUser = {
        id: userData.id,
        username: userData.username,
        role: userData.role as UserRole,
      }
      setStoredUser(authUser)
      setUser(authUser)
    }
    return {}
  }, [])

  const logout = useCallback(() => {
    removeToken()
    removeStoredUser()
    setUser(null)
  }, [])

  const hasRole = useCallback(
    (role: UserRole | UserRole[]) => {
      if (!user) return false
      if (Array.isArray(role)) return role.includes(user.role)
      return user.role === role
    },
    [user]
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
