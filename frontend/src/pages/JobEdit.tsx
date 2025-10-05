import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api'

export default function JobEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [job, setJob] = useState<any | null>(null)
  const [title, setTitle] = useState('')
  const [code, setCode] = useState('')
  const [closeDate, setCloseDate] = useState('')
  const [client, setClient] = useState<number | ''>('')
  const [statusInput, setStatusInput] = useState<'active' | 'inactive' | ''>('')
  const [clients, setClients] = useState<Array<{ id: number; name: string }>>([])
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!id) return
    api.get(`/api/jobs/${id}/`).then((r) => {
      setJob(r.data)
      setTitle(r.data.title)
      setCode(r.data.code)
      // convert server ISO datetime to local 'datetime-local' input value (YYYY-MM-DDTHH:MM)
      const iso = r.data.close_date
      if (iso) {
        try {
          const d = new Date(iso)
          const pad = (n: number) => String(n).padStart(2, '0')
          const local = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
          setCloseDate(local)
        } catch (e) {
          setCloseDate(r.data.close_date.replace('Z', ''))
        }
      } else {
        setCloseDate('')
      }
      setClient(typeof r.data.client_company === 'object' ? r.data.client_company.id : r.data.client_company)
      setStatusInput(r.data.status || '')
    })
    api.get('/api/clients/').then((r) => setClients(r.data)).catch(() => {})
  }, [id])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setLoading(true)
    try {
      // normalize close date: accept DD.MM.YYYY HH:MM and convert to ISO-like
      let normalizedClose = closeDate
      const ddmmyyyyRegex = /^(\d{1,2})\.(\d{1,2})\.(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/
      const m = String(closeDate || '').match(ddmmyyyyRegex)
      if (m) {
        const day = m[1].padStart(2, '0')
        const month = m[2].padStart(2, '0')
        const year = m[3]
        const hour = m[4].padStart(2, '0')
        const minute = m[5].padStart(2, '0')
        const sec = m[6]
        if (sec) {
          normalizedClose = `${year}-${month}-${day}T${hour}:${minute}:${sec}`
        } else {
          normalizedClose = `${year}-${month}-${day}T${hour}:${minute}`
        }
      }

      const payload: any = { title, code, close_date: normalizedClose }
      if (client) payload.client_company = client
      if (statusInput) payload.status = statusInput
      const r = await api.put(`/api/jobs/${id}/`, payload)
      navigate(`/jobs/${id}`)
    } catch (e: any) {
      if (e.response && e.response.data) {
        setFieldErrors(e.response.data)
        setError(Object.keys(e.response.data).length ? 'Please fix the errors below' : JSON.stringify(e.response.data))
      } else {
        setError(String(e))
      }
    } finally {
      setLoading(false)
    }
  }

  if (!job) return <div>Loading...</div>

  return (
    <div>
      <h3>Edit Job</h3>
      <form onSubmit={submit}>
        <div className="form-row-inline form-row-inline--nowrap">
          <div className="form-col form-col--xs">
            <label>Code</label>
            <input className={fieldErrors.code ? 'error' : ''} value={code} onChange={(e) => setCode(e.target.value)} />
            {fieldErrors.code && <div className="form-error">{fieldErrors.code.join(', ')}</div>}
          </div>

          <div className="form-col form-col--md">
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
            {fieldErrors.title && <div className="form-error">{fieldErrors.title.join(', ')}</div>}
          </div>

          <div className="form-col form-col--sm">
            <label>Client</label>
            <select value={client as any} onChange={(e) => setClient(e.target.value ? Number(e.target.value) : '')}>
              <option value="">-- none --</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {fieldErrors.client_company && <div className="form-error">{fieldErrors.client_company.join(', ')}</div>}
          </div>

          <div className="form-col form-col--xs">
            <label>Status</label>
            <select value={statusInput} onChange={(e) => setStatusInput(e.target.value as any)}>
              <option value="">-- default (active) --</option>
              <option value="active">Open</option>
              <option value="inactive">Closed</option>
            </select>
            {fieldErrors.status && <div className="form-error">{fieldErrors.status.join(', ')}</div>}
          </div>

          <div className="form-col form-col--lg">
            <label>Closing date</label>
            <input type="datetime-local" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} />
            {fieldErrors.close_date && <div className="form-error">{fieldErrors.close_date.join(', ')}</div>}
          </div>

          <div className="form-actions" style={{ minWidth: 140 }}>
            <button className="btn-primary" type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save'}</button>
          </div>
        </div>
      </form>
      {error && <div className="form-error">{error}</div>}
    </div>
  )
}
