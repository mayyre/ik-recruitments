import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../state/auth'

export default function RequireAuth({ children }: { children: JSX.Element }) {
  const { token } = useAuth()
  const location = useLocation()

  if (!token) {
    // Redirect to login, preserving where the user wanted to go
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}
