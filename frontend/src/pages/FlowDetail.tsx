import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../api'

export default function FlowDetail(){
  const { id } = useParams()
  const [flow, setFlow] = useState<any | null>(null)
  useEffect(()=>{ if(!id) return; api.get(`/api/flows/${id}/`).then(r=>setFlow(r.data)).catch(()=>setFlow(null))}, [id])
  if (!flow) return <div>Loading...</div>
  return (
    <div>
      <h3>Flow #{flow.id}</h3>
      <div className="card">
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div><strong>Candidate:</strong> <Link to={`/candidates/${flow.candidate}`}>{flow.candidate_display || flow.candidate}</Link></div>
          <div><strong>Job:</strong> <Link to={`/jobs/${flow.job_posting}`}>{flow.job_posting_display || flow.job_posting}</Link></div>
          <div><strong>Status:</strong> {flow.status_display || flow.status}</div>
          {flow.created_at && <div><strong>Created:</strong> {new Date(flow.created_at).toLocaleString()}</div>}
        </div>
        <div style={{ marginTop: 12 }}>
          <Link to={`/activities/new?flow=${flow.id}`} className="btn">Add Activity</Link>
        </div>

        <div style={{ marginTop: 12 }}>
          <strong>Activities</strong>
          {flow.activities && flow.activities.length ? (
            <ul>
              {flow.activities.map((a:any)=> (
                <li key={a.id}>
                  {a.activity_display || a.activity} — {a.status_display || a.status}
                  {a.note ? (<span> — {a.note}</span>) : null}
                </li>
              ))}
            </ul>
          ) : (<div>No activities</div>)}
        </div>
      </div>
    </div>
  )
}
