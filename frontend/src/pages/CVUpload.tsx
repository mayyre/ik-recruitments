import React, { useEffect, useState } from 'react'
import api from '../api'

type CVStatus = {
  id: number
  uploaded_at?: string
  parsed_data?: Record<string, any> | null
}

export default function CVUpload() {
  const [files, setFiles] = useState<FileList | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [cvStatuses, setCvStatuses] = useState<CVStatus[]>([])
  const [candidates, setCandidates] = useState<Array<{ id: number; first_name: string; last_name: string }>>([])
  const [selectedCandidate, setSelectedCandidate] = useState<number | ''>('')

  const onSelect = (e: React.ChangeEvent<HTMLInputElement>) => setFiles(e.target.files)

  useEffect(() => {
    let mounted = true
    api
      .get('/api/candidates/')
      .then((r) => mounted && setCandidates(r.data))
      .catch(() => mounted && setCandidates([]))
    return () => {
      mounted = false
    }
  }, [])

  const pollStatuses = async (ids: number[]) => {
    const statuses: CVStatus[] = []
    for (const id of ids) {
      try {
        const r = await api.get(`/api/cvs/${id}/`)
        statuses.push({ id, uploaded_at: r.data.uploaded_at, parsed_data: r.data.parsed_data || null })
      } catch {
        statuses.push({ id, parsed_data: null })
      }
    }
    setCvStatuses(statuses)
    return statuses
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!files || files.length === 0) return
    if (!selectedCandidate) return setMessage('Please select a candidate before uploading')
    const form = new FormData()
    for (let i = 0; i < files.length; i++) form.append('files', files[i])
    form.append('candidate', String(selectedCandidate))
    setLoading(true)
    setMessage(null)
    try {
      const r = await api.post('/api/cvs/bulk_upload/', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      const created: number[] = r.data.created || []
      setMessage(`Uploaded ${created.length} file(s)`)
      // initial statuses
      await pollStatuses(created)

      // poll until parsed or timeout
      const start = Date.now()
      const timeout = 30_000 // 30s
      const interval = 2000
      let done = false
      while (!done && Date.now() - start < timeout) {
        await new Promise((res) => setTimeout(res, interval))
        const list = await pollStatuses(created)
        done = list.every((s) => s.parsed_data !== null)
      }
      if (!cvStatuses.length) {
        // final fetch if none
        await pollStatuses(created)
      }
    } catch (e: any) {
      const err = e?.response?.data || e.message
      const text = typeof err === 'string' ? err : JSON.stringify(err)
      setMessage('Upload failed: ' + text)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h3>CV Upload</h3>
      </div>
      <div className="card">
        <form onSubmit={submit}>
          <div className="form-row-inline">
            <div className="form-col form-col--md">
              <label>Candidate</label>
              <select value={selectedCandidate as any} onChange={(e) => setSelectedCandidate(e.target.value ? Number(e.target.value) : '')}>
                <option value="">-- select candidate --</option>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.first_name} {c.last_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-col form-col--lg">
              <label>Select one or more files</label>
              <input type="file" multiple onChange={onSelect} />
            </div>

            <div className="form-col form-col--xs" style={{ alignSelf: 'end' }}>
              <div className="form-actions">
                <button className="btn-primary" disabled={loading} type="submit">
                  {loading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </div>
          </div>
        </form>
        {message && <div style={{ marginTop: 12 }}>{message}</div>}

        {cvStatuses.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <h4>Parsing status</h4>
            <ul>
              {cvStatuses.map((s) => (
                <li key={s.id} className="card" style={{ marginBottom: 8 }}>
                  <div>
                    <strong>CV #{s.id}</strong> — uploaded: {s.uploaded_at || 'unknown'}
                  </div>
                  <div>Status: {s.parsed_data ? 'Parsed' : 'Parsing / Pending'}</div>
                  {s.parsed_data && (
                    <div style={{ marginTop: 8 }}>
                      <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(s.parsed_data, null, 2)}</pre>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
