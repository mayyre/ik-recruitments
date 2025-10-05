import React, { useEffect, useState } from 'react'
import api from '../api'
import { useNavigate } from 'react-router-dom'

export default function CandidateCreate() {
  const [cvs, setCvs] = useState<any[]>([])
  const [selectedCv, setSelectedCv] = useState<number | null>(null)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({})
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/api/cvs/').then((r) => setCvs(r.data)).catch(() => setCvs([]))
  }, [])

  useEffect(() => {
    if (!selectedCv) return
    const c = cvs.find((cv) => cv.id === selectedCv)
    if (!c) return
    const parsed = c.parsed_data || {}
    if (parsed.first_name) setFirstName(parsed.first_name)
    if (parsed.last_name) setLastName(parsed.last_name)
    if (parsed.email) setEmail(parsed.email)
    if (parsed.phone) setPhone(parsed.phone)
  }, [selectedCv, cvs])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    // client-side validation
    if (!firstName.trim() || !lastName.trim()) return setError('First and last name are required')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Email appears invalid')
    setLoading(true)
    try {
      const payload = { first_name: firstName, last_name: lastName, email, phone }
      const r = await api.post('/api/candidates/', payload)
      navigate(`/candidates/${r.data.id}`)
    } catch (e: any) {
      const resp = e?.response?.data
      if (resp && typeof resp === 'object') {
        setFieldErrors(resp)
        const msgs = Object.entries(resp).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('; ')
        setError(msgs)
      } else {
        setError(String(e))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header"><h3>Create Candidate</h3></div>
      <div className="card">
        <div style={{ marginBottom: 12 }}>
          <label>Prefill from uploaded CV</label>
          <select value={selectedCv ?? ''} onChange={(e) => setSelectedCv(e.target.value ? Number(e.target.value) : null)}>
            <option value="">-- none --</option>
            {cvs.map((cv) => (
              <option key={cv.id} value={cv.id}>{`CV #${cv.id} (${cv.uploaded_at || 'unknown'})`}</option>
            ))}
          </select>
        </div>

        <form onSubmit={submit}>
          <div className="form-row">
            <label>First name</label>
            <input className={fieldErrors.first_name ? 'error' : ''} value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            {fieldErrors.first_name && <div className="form-error">{fieldErrors.first_name.join(', ')}</div>}
          </div>
          <div className="form-row">
            <label>Last name</label>
            <input className={fieldErrors.last_name ? 'error' : ''} value={lastName} onChange={(e) => setLastName(e.target.value)} />
            {fieldErrors.last_name && <div className="form-error">{fieldErrors.last_name.join(', ')}</div>}
          </div>
          <div className="form-row">
            <label>Email</label>
            <input className={fieldErrors.email ? 'error' : ''} value={email} onChange={(e) => setEmail(e.target.value)} />
            {fieldErrors.email && <div className="form-error">{fieldErrors.email.join(', ')}</div>}
          </div>
          <div className="form-row">
            <label>Phone</label>
            <input className={fieldErrors.phone ? 'error' : ''} value={phone} onChange={(e) => setPhone(e.target.value)} />
            {fieldErrors.phone && <div className="form-error">{fieldErrors.phone.join(', ')}</div>}
          </div>

          <div className="form-actions">
            <button className="btn-primary" type="submit" disabled={loading}>{loading ? 'Saving...' : 'Create Candidate'}</button>
          </div>
        </form>
        {error && <div className="form-error">{String(error)}</div>}
      </div>
    </div>
  )
}
