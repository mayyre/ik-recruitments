import React, { useState } from 'react'
import api from '../api'
import { useNavigate } from 'react-router-dom'

export default function JobCreate() {
  const [title, setTitle] = useState('')
  const [code, setCode] = useState('')
  const [closeDate, setCloseDate] = useState('')
  const [client, setClient] = useState<number | ''>('')
  const [statusInput, setStatusInput] = useState<'active' | 'inactive' | ''>('')
  const [clients, setClients] = useState<Array<{ id: number; name: string }>>([])
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({})
  const navigate = useNavigate()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
  const trimmedTitle = title.trim()
  const trimmedCode = code.trim()
  const trimmedClose = String(closeDate || '').trim()
  if (!trimmedTitle) return setError('Title is required')
  if (!trimmedCode) return setError('Code is required')
  if (!trimmedClose) return setError('Closing date is required')
    setError(null)
    setFieldErrors({})
    let loading = true

  // client-side validation (double-check)
  if (!title.trim()) return setError('Title is required')
  if (!code.trim()) return setError('Code is required')
  if (!closeDate) return setError('Closing date is required')

    try {
    // normalize close date: accept "DD.MM.YYYY HH:MM" pasted by user and convert to ISO-like
    let normalizedClose = closeDate
    // match 13.10.2025 19:51 or 13.10.2025 19:51:00
    const ddmmyyyyRegex = /^(\d{1,2})\.(\d{1,2})\.(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/
    const m = String(closeDate || '').match(ddmmyyyyRegex)
    if (m) {
      const day = m[1].padStart(2, '0')
      const month = m[2].padStart(2, '0')
      const year = m[3]
      const hour = m[4].padStart(2, '0')
      const minute = m[5].padStart(2, '0')
      normalizedClose = `${year}-${month}-${day}T${hour}:${minute}`
    }

    const payload: any = { title, code, close_date: normalizedClose }
    if (client) payload.client_company = client
    // map human-friendly status labels to API choices if user selected one
    if (statusInput) payload.status = statusInput
      const r = await api.post('/api/jobs/', payload)
      navigate(`/jobs/${r.data.id}`)
    } catch (e: any) {
      // show validation errors from DRF
      console.error('JobCreate submit error', e)
      if (e.response && e.response.data) {
        const data = e.response.data
        if (typeof data === 'object') {
          setFieldErrors(data)
          setError(Object.keys(data).length ? 'Please fix the errors below' : JSON.stringify(data))
        } else {
          setError(String(data))
        }
      } else if (e.message === 'Network Error' || (e.request && !e.response)) {
        // likely a connectivity problem to the API base URL
        const baseUrl = (api as any).defaults && (api as any).defaults.baseURL ? (api as any).defaults.baseURL : 'unknown'
        setError(`Network error: could not reach API at ${baseUrl}/api/jobs/ — check backend is running and CORS/proxy settings`) 
      } else {
        setError(String(e))
      }
    } finally {
      loading = false
    }
  }

  React.useEffect(() => {
    api.get('/api/clients/').then((r) => setClients(r.data)).catch(() => {})
  }, [])

  return (
    <div>
      <div className="page-header"><h3>Create Job</h3></div>
      <div className="card">
        <form onSubmit={submit}>
          <div className="form-row-inline form-row-inline--nowrap">
            <div className="form-col form-col--xs">
              <label>Code</label>
              <input value={code} onChange={(e) => setCode(e.target.value)} />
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
          </div>
          <div className="form-actions">
            <button className="btn-primary" type="submit">Create</button>
          </div>
        </form>
        {error && <div className="form-error">{error}</div>}
      </div>
    </div>
  )
}
