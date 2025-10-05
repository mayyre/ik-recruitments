import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'

type Job = {
  id: number
  title: string
  code: string
  client_company: number | { id: number; name: string }
  status: string
  close_date?: string | null
  description?: string | null
  hr_company_display?: string
  client_company_display?: string
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[] | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(25)
  const [total, setTotal] = useState<number | null>(null)
  const [hasNext, setHasNext] = useState(false)
  const [hasPrev, setHasPrev] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Create form states & styles
  const [showCreate, setShowCreate] = useState(false)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({
    title: '',
    code: '',
    client_company: '',
    status: 'open',
    close_date: ''
  })
  const [formError, setFormError] = useState<string | null>(null)

  const styles = {
    formCard: {
      maxWidth: 900,
      width: '100%',
      margin: '12px 0',
      padding: 14,
      border: '1px solid #e6e9ee',
      borderRadius: 10,
      boxShadow: '0 4px 12px rgba(16,24,40,0.04)',
      background: '#fff'
    },
    row: {
      display: 'flex',
      gap: 12,
      flexWrap: 'wrap' as const
    },
    field: { flex: 1, minWidth: 220 },
    label: { display: 'block', marginBottom: 6, fontSize: 13, color: '#17233d' },
    input: {
      width: '100%',
      padding: '10px 12px',
      borderRadius: 8,
      border: '1px solid #d0d7e2',
      fontSize: 14,
      outline: 'none'
    },
    actions: { display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' },
    smallMuted: { fontSize: 13, color: '#6b7280' }
  }

  const deleteJob = async (id: number) => {
    if (!confirm('Bu ilanı silmek istediğinize emin misiniz?')) return
    try {
      await api.delete(`/api/jobs/${id}/`)
      setJobs((prev) => (prev ? prev.filter((j) => j.id !== id) : []))
    } catch (e: any) {
      alert('İlan silinirken hata oluştu: ' + String(e?.response?.data || e))
    }
  }

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError(null)
    api
      .get('/api/jobs/', { params: { page, page_size: pageSize } })
      .then((res) => {
        if (!mounted) return
        const data = res.data
        if (Array.isArray(data)) {
          setJobs(data as Job[])
          setTotal(null)
          setHasNext(false)
          setHasPrev(false)
        } else if (data && data.results) {
          setJobs(data.results)
          setTotal(typeof data.count === 'number' ? data.count : null)
          setHasNext(Boolean(data.next))
          setHasPrev(Boolean(data.previous))
        } else {
          setJobs([])
        }
      })
      .catch((e: any) => {
        if (e?.response?.status === 403) setError('Bu kaynağı görüntüleme izniniz yok.')
        else setError(String(e))
      })
      .finally(() => setLoading(false))

    return () => {
      mounted = false
    }
  }, [page, pageSize])

  if (loading) return <div>Loading jobs...</div>
  if (error) return <div style={{ color: 'red' }}>{error}</div>

  return (
    <div>
      <h3>Job postings</h3>
      <div style={{ marginBottom: 12 }}>
        <button
          className="btn"
          onClick={() => {
            setShowCreate((s) => !s)
            setFormError(null)
          }}
          style={{
            display: 'inline-block',
            padding: '8px 14px',
            backgroundColor: '#0b74ff',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer'
          }}
        >
          + New job
        </button>
        {showCreate && (
          <div style={styles.formCard}>
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                setFormError(null)
                if (!form.title.trim()) {
                  setFormError('Title is required')
                  return
                }
                setCreating(true)
                try {
                  const payload = {
                    title: form.title,
                    code: form.code || undefined,
                    client_company: form.client_company || undefined,
                    status: form.status,
                    close_date: form.close_date || null
                  }
                  const res = await api.post('/api/jobs/', payload)
                  // prepend new job to list if successful
                  setJobs((prev) => (prev ? [res.data, ...prev] : [res.data]))
                  setShowCreate(false)
                  setForm({ title: '', code: '', client_company: '', status: 'open', close_date: '' })
                } catch (err: any) {
                  setFormError(err?.response?.data?.detail || String(err))
                } finally {
                  setCreating(false)
                }
              }}
            >
              <div style={styles.row}>
                <div style={styles.field}>
                  <label style={styles.label}>Title</label>
                  <input
                    style={styles.input}
                    name="title"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Senior Frontend Engineer"
                  />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Code</label>
                  <input
                    style={styles.input}
                    name="code"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="J-1234"
                  />
                </div>
              </div>
              <div style={{ ...styles.row, marginTop: 12 }}>
                <div style={styles.field}>
                  <label style={styles.label}>Client company (name or id)</label>
                  <input
                    style={styles.input}
                    name="client_company"
                    value={form.client_company}
                    onChange={(e) => setForm({ ...form, client_company: e.target.value })}
                    placeholder="Acme Inc"
                  />
                </div>
                <div style={{ ...styles.field, maxWidth: 220 }}>
                  <label style={styles.label}>Status</label>
                  <select
                    style={styles.input as any}
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                    <option value="paused">Paused</option>
                  </select>
                </div>
                <div style={{ ...styles.field, maxWidth: 220 }}>
                  <label style={styles.label}>Close date</label>
                  <input
                    style={styles.input}
                    type="datetime-local"
                    value={form.close_date}
                    onChange={(e) => setForm({ ...form, close_date: e.target.value })}
                  />
                </div>
              </div>
              {formError && <div style={{ color: 'crimson', marginTop: 10 }}>{formError}</div>}
              <div style={styles.actions}>
                <button
                  type="submit"
                  disabled={creating}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: '#0b74ff',
                    color: '#fff',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  {creating ? 'Creating...' : 'Create job'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: '#f3f4f6',
                    color: '#111827',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <div style={{ marginLeft: 'auto', ...styles.smallMuted }}>Responsive form — autosized</div>
              </div>
            </form>
          </div>
        )}
      </div>
      {jobs && jobs.length ? (
        <>
          <div className="data-table" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #e6e9ee' }}>
                  <th style={{ padding: '10px' }}>HR Company</th>
                  <th style={{ padding: '10px' }}>Client</th>
                  <th style={{ padding: '10px' }}>Code</th>
                  <th style={{ padding: '10px' }}>Title</th>
                  <th style={{ padding: '10px' }}>Description</th>
                  <th style={{ padding: '10px' }}>Status</th>
                  <th style={{ padding: '10px' }}>Closing</th>
                  <th style={{ padding: '10px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>{(j as any).hr_company_display || ''}</td>
                    <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>{(j as any).client_company_display || (typeof j.client_company === 'object' ? (j.client_company as any).name : j.client_company)}</td>
                    <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>{j.code}</td>
                    <td style={{ padding: '10px' }}>
                      <Link to={`/jobs/${j.id}`}>{j.title}</Link>
                    </td>
                    <td style={{ padding: '10px', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{j.description || '—'}</td>
                    <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>{j.status}</td>
                    <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>{j.close_date ? new Date(j.close_date).toLocaleString() : '—'}</td>
                    <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>
                      <button className="btn btn-small btn-danger" onClick={() => deleteJob(j.id)} style={{ marginRight: 8 }}>Sil</button>
                      <Link to={`/jobs/${j.id}/edit`} className="btn btn-small btn-warning">Düzenle</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
            <button className="btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={!hasPrev}>
              Previous
            </button>
            <div>Page {page}{total ? ` — ${total} items` : ''}</div>
            <button className="btn" onClick={() => setPage((p) => p + 1)} disabled={!hasNext}>
              Next
            </button>
          </div>
        </>
      ) : (
        <div>No jobs found</div>
      )}
    </div>
  )
}
