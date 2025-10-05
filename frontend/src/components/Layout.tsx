import React, { useEffect, useState, useRef } from 'react'
import Sidebar from './Sidebar'
import api from '../api'
import { useAuth } from '../state/auth'

export default function Layout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [profile, setProfile] = useState<any | null>(null)
  const { logout } = useAuth()
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(()=>{
    let mounted = true
    const load = async () => {
      try {
        const r = await api.get('/api/profile/')
        if (mounted) setProfile(r.data)
      } catch (e) {
        // ignore
      }
    }
    load()
    return ()=>{ mounted = false }
  }, [])

  useEffect(()=>{
    const onDoc = (ev: MouseEvent) => { if (!ref.current) return; if (!ref.current.contains(ev.target as Node)) setOpen(false) }
    document.addEventListener('click', onDoc)
    return ()=> document.removeEventListener('click', onDoc)
  }, [])

  const handleLogout = () => {
    logout()
    // allow app to navigate via auth state
  }

  return (
    <div className="app-root">
      <Sidebar />
      <div style={{ flex: 1 }}>
        <header style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 20px', alignItems: 'center' }}>
          <div ref={ref} style={{ position: 'relative' }}>
            <button className="btn" onClick={() => setOpen(!open)} aria-haspopup="true" aria-expanded={open} title="Profil" style={{ padding: 6, borderRadius: 999, background: 'rgba(15,23,42,0.04)' }}>
              {/* larger head icon */}
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ verticalAlign: 'middle' }}>
                <path d="M12 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5z" fill="#0f172a" opacity="0.95"/>
                <path d="M4 20c0-4.418 3.582-8 8-8s8 3.582 8 8" stroke="#0f172a" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            {open && (
              <div style={{ position: 'absolute', right: 0, marginTop: 8, minWidth: 220, zIndex: 40 }}>
                <div className="card" style={{ padding: 12 }}>
                  <div style={{ fontWeight: 700 }}>{profile?.username || 'Kullanıcı'}</div>
                  <div className="muted" style={{ fontSize: 13 }}>{profile?.email}</div>
                  <div style={{ marginTop: 8 }}>
                    <button className="btn" onClick={()=> window.location.href='/profile'}>Profil</button>
                    <button className="btn btn-danger" style={{ marginLeft: 8 }} onClick={handleLogout}>Logout</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>
        <main className="app-main">{children}</main>
      </div>
    </div>
  )
}
