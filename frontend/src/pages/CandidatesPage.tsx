import React, { useEffect, useState } from 'react'
import api from '../api'
import { Link } from 'react-router-dom'

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize] = useState(25)
  const [total, setTotal] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = async (search = '') => {
    setLoading(true)
    setError(null)
    try {
      const r = await api.get('/api/candidates/', { params: { search, page, page_size: pageSize } })
      const data = r.data
      if (data && data.results) {
        setCandidates(data.results)
        setTotal(typeof data.count === 'number' ? data.count : null)
      } else if (Array.isArray(data)) {
        setCandidates(data)
        setTotal(null)
      } else {
        setCandidates([])
      }
    } catch (e: any) {
      if (e?.response?.status === 403) setError('Bu kaynağı görüntüleme izniniz yok.')
      else setError(String(e))
      setCandidates([])
    } finally {
      setLoading(false)
    }
  }

  // load whenever page or search query changes
  useEffect(() => { load(q) }, [page, q])

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault()
    // setting page to 1 will trigger effect and load with current `q`
    setPage(1)
  }

  return (
    <div>
      <div className="page-header">
        <h3>Candidates</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <form onSubmit={onSearch} style={{ display: 'flex', gap: 8 }}>
            <input placeholder="Search by name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="btn-primary" type="submit">Search</button>
          </form>
          <a href="/candidates/new" className="btn-primary">+ New Candidate</a>
        </div>
      </div>
      {loading && <div>Loading candidates...</div>}
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 12 }}>
        {candidates && candidates.length ? (
          candidates.map((c) => (
            <div className="card" key={c.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{c.first_name} {c.last_name}</div>
                  <div style={{ color: '#6b7280', fontSize: 13 }}>{c.email || ''} • {c.phone || ''}</div>
                </div>
                <div>
                  <Link to={`/candidates/${c.id}`}>View</Link>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="card">{error ? error : 'No candidates'}</div>
        )}
      </div>
      <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <button className="btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page===1}>Previous</button>
        <div>Page {page}{total ? ` — ${total} items` : ''}</div>
        <button className="btn" onClick={() => setPage(p => p + 1)}>Next</button>
      </div>
    </div>
  )
}
