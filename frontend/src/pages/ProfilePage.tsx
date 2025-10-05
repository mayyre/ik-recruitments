import React, { useEffect, useState } from 'react'
import api from '../api'

export default function ProfilePage(){
  const [profile, setProfile] = useState<any | null>(null)
  useEffect(()=>{ api.get('/api/profile/').then(r=>setProfile(r.data)).catch(()=>setProfile(null)) }, [])
  if (!profile) return <div>Loading...</div>
  return (
    <div>
      <h3>Profile</h3>
      <div className="card">
        <div><strong>Username:</strong> {profile.username}</div>
        <div><strong>Email:</strong> {profile.email}</div>
        <div><strong>Allowed clients:</strong> {profile.allowed_clients && profile.allowed_clients.length ? profile.allowed_clients.join(', ') : 'None'}</div>
      </div>
    </div>
  )
}
