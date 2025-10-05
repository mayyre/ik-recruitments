import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api'

export default function JobDetail() {
  const { id } = useParams()
  const [job, setJob] = useState<any | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    api
      .get(`/api/jobs/${id}/`)
      .then((r) => setJob(r.data))
      .catch((e) => setError(String(e)))
  }, [id])

  if (error) return <div style={{ color: 'red' }}>{error}</div>
  if (!job) return <div>Loading...</div>

  return (
    <div>
      <h3>{job.title}</h3>
      <p>Code: {job.code}</p>
      <p>Status: {job.status}</p>
      <p>Closing: {job.close_date ? new Date(job.close_date).toLocaleString() : '—'}</p>
    </div>
  )
}
