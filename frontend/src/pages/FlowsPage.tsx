import React, { useEffect, useState } from 'react'
import api from '../api'
import { Link } from 'react-router-dom'

export default function FlowsPage() {
  const [flows, setFlows] = useState<any[]>([])
  const [filters, setFilters] = useState({ job_code: '', job_title: '', candidate_name: '', company: '', school: '' })
  const [page, setPage] = useState(1)
  const [pageSize] = useState(25)
  const [total, setTotal] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function load(pageOverride?: number) {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
    const p = typeof pageOverride === 'number' ? pageOverride : page
    params.set('page', String(p))
    params.set('page_size', String(pageSize))
    setError(null)
    setLoading(true)
    const r = await api.get(`/api/flows/?${params.toString()}`).catch((e) => {
      if (e?.response?.status === 403) setError('Bu kaynağı görüntüleme izniniz yok.')
      else setError(String(e))
      return null
    })
    setLoading(false)
    if (!r) return
    const data = r.data
    if (data && data.results) {
      setFlows(data.results)
      setTotal(typeof data.count === 'number' ? data.count : null)
    } else if (Array.isArray(data)) {
      setFlows(data)
      setTotal(null)
    } else {
      setFlows([])
    }
  }

  // Load when page changes (covers initial load too)
  useEffect(() => { load() }, [page])

  function onFilterKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      // reset to first page and reload
      setPage(1)
      load(1)
    }
  }

  function onClearFilters() {
    setFilters({ job_code: '', job_title: '', candidate_name: '', company: '', school: '' })
    setPage(1)
  }

  return (
    <div className="page">
      <h2>Aday Akışları</h2>
      <div className="card">
        <div className="form-row-inline form-row-inline--nowrap">
          <div className="form-col form-col--xs">
            <label>Job code</label>
            <input value={filters.job_code} onKeyDown={onFilterKeyDown} onChange={(e) => setFilters(f => ({ ...f, job_code: e.target.value }))} />
          </div>
          <div className="form-col form-col--md">
            <label>Job title</label>
            <input value={filters.job_title} onKeyDown={onFilterKeyDown} onChange={(e) => setFilters(f => ({ ...f, job_title: e.target.value }))} />
          </div>
          <div className="form-col form-col--md">
            <label>Candidate name</label>
            <input value={filters.candidate_name} onKeyDown={onFilterKeyDown} onChange={(e) => setFilters(f => ({ ...f, candidate_name: e.target.value }))} />
          </div>
          <div className="form-col form-col--sm">
            <label>Company (work)</label>
            <input value={filters.company} onKeyDown={onFilterKeyDown} onChange={(e) => setFilters(f => ({ ...f, company: e.target.value }))} />
          </div>
          <div className="form-col form-col--sm">
            <label>School</label>
            <input value={filters.school} onKeyDown={onFilterKeyDown} onChange={(e) => setFilters(f => ({ ...f, school: e.target.value }))} />
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <button className="btn" onClick={() => { setPage(1); load(1) }} disabled={loading}>{loading ? 'Loading...' : 'Filter'}</button>
            <button className="btn btn-ghost" onClick={() => { onClearFilters(); load(1) }} disabled={loading}>Clear</button>
          </div>
        </div>
          <div style={{ marginTop: 12 }}>
          {flows.length ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 12 }}>
              {flows.map((f) => (
                <div className="card" key={f.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{f.job_posting_display || f.job_posting}</div>
                      <div style={{ color: '#6b7280', fontSize: 13 }}>{f.candidate_display || f.candidate} • {f.status_display || (f.status ? f.status : '—')}</div>
                      {f.activities && f.activities.length ? (
                        <div style={{ marginTop: 6 }} className="muted">Not: {f.activities[0].note}</div>
                      ) : null}
                    </div>
                    <div>
                      <Link to={`/flows/${f.id}`}>Görüntüle</Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            ) : (<div style={{ color: '#6b7280' }}>{error ? error : (loading ? 'Yükleniyor...' : 'Akış yok')}</div>)}
          <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
              <button className="btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page===1 || loading}>Önceki</button>
              <div>Sayfa {page}{total ? ` — ${total} kayıt` : ''}</div>
              <button className="btn" onClick={() => setPage(p => p + 1)} disabled={loading}>Sonraki</button>
          </div>
        </div>
      </div>
    </div>
  )
}
