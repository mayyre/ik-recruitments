import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../state/auth'
import api from '../api'

type Profile = {
  username?: string
  is_superuser?: boolean
  roles?: string[]
}

export default function Sidebar() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const r = await api.get('/api/profile/')
        if (mounted) setProfile(r.data)
      } catch (e) {
        // fallback: try to decode token for username
        try {
          const t = token
          if (t) {
            const parts = t.split('.')
            if (parts.length >= 2) {
              const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
              if (mounted) setProfile({ username: payload.username, is_superuser: payload.is_superuser })
            }
          }
        } catch {}
      }
    }
    if (token) load()
    return () => { mounted = false }
  }, [token])

  if (!token) return null

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const isAdmin = profile?.is_superuser || (profile?.roles || []).includes('admin')

  return (
    <aside className="app-sidebar">
      <div className="brand">Recruitment</div>
      <div style={{ marginBottom: 8, color: 'rgba(255,255,255,0.7)' }}>{profile?.username || ''}</div>
      <nav>
        <ul>
          <li><Link to="/jobs">Jobs</Link></li>
          <li><Link to="/candidates">Candidates</Link></li>
          <li><Link to="/cvs">CV Upload</Link></li>
          <li><Link to="/flows">Flows</Link></li>
              <li><Link to="/reports">Reports</Link></li>
          <li><Link to="/clients">Clients</Link></li>
        </ul>
      </nav>
      {/* Logout moved to header dropdown */}
    </aside>
  )
}
