import React, { useEffect, useState } from 'react'
import api from '../api'
import { useNavigate, useSearchParams } from 'react-router-dom'

export default function FlowCreate() {
  const [jobs, setJobs] = useState<any[]>([])
  const [candidates, setCandidates] = useState<any[]>([])
  const [statuses, setStatuses] = useState<any[]>([])
  const [jobId, setJobId] = useState<number | ''>('')
  const [candidateId, setCandidateId] = useState<number | ''>('')
  const [statusId, setStatusId] = useState<number | ''>('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    api.get('/api/jobs/').then((r) => setJobs(r.data)).catch(() => setJobs([]))
    api.get('/api/candidates/').then((r) => setCandidates(r.data)).catch(() => setCandidates([]))
    api.get('/api/statuses/').then((r) => setStatuses(r.data)).catch(() => setStatuses([]))
    const cand = searchParams.get('candidate')
    if (cand) setCandidateId(Number(cand))
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!jobId || !candidateId) return setError('Job and Candidate are required')
    setLoading(true)
    try {
      const payload: any = { job_posting: jobId, candidate: candidateId }
      if (statusId) payload.status = statusId
  const r = await api.post('/api/flows/', payload)
  // navigate to candidate detail and signal it to refresh flows
  navigate(`/candidates/${candidateId}`, { state: { refresh: true } })
    } catch (e: any) {
      setError(e?.response?.data || String(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header"><h3>Start Candidate Flow</h3></div>
      <div className="card">
        <form onSubmit={submit}>
          <div className="form-row-inline form-row-inline--nowrap">
            <div className="form-col form-col--md">
              <label>Job</label>
              <select value={jobId as any} onChange={(e) => setJobId(e.target.value ? Number(e.target.value) : '')}>
                <option value="">-- choose job --</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>{`${j.title} (${j.code})`}</option>
                ))}
              </select>
            </div>

            <div className="form-col form-col--md">
              <label>Candidate</label>
              <select value={candidateId as any} onChange={(e) => setCandidateId(e.target.value ? Number(e.target.value) : '')}>
                <option value="">-- choose candidate --</option>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>{`${c.first_name} ${c.last_name}`}</option>
                ))}
              </select>
            </div>

            <div className="form-col form-col--sm">
              <label>Initial status (optional)</label>
              <select value={statusId as any} onChange={(e) => setStatusId(e.target.value ? Number(e.target.value) : '')}>
                <option value="">-- default --</option>
                {statuses.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="form-col form-col--xs" style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button className="btn-primary" type="submit" disabled={loading}>{loading ? 'Starting...' : 'Start Flow'}</button>
            </div>
          </div>
        </form>
        {error && <div className="form-error">{String(error)}</div>}
      </div>
    </div>
  )
}
