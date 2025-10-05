import React, { useEffect, useState } from 'react'
import { useParams, useLocation } from 'react-router-dom'
import api from '../api'

export default function CandidateDetail() {
  const { id } = useParams()
  const [candidate, setCandidate] = useState<any | null>(null)
  const [flows, setFlows] = useState<any[]>([])
  const [eduForm, setEduForm] = useState({ school: "", degree: "", start_date: "", end_date: "" })
  const [workForm, setWorkForm] = useState({ company: "", position: "", start_date: "", end_date: "" })
  const [error, setError] = useState<string | null>(null)
  const [eduError, setEduError] = useState<string | null>(null)
  const [workError, setWorkError] = useState<string | null>(null)

  const location = useLocation()

  useEffect(() => {
    if (!id) return
    api
      .get(`/api/candidates/${id}/`)
      .then((r) => setCandidate(r.data))
      .catch((e) => setError(String(e)))
    api.get(`/api/flows/?candidate=${id}`).then((r) => setFlows(r.data)).catch(() => {})
  }, [id])

  // re-fetch flows when navigation state requests a refresh
  useEffect(() => {
    if (!id) return
    const s: any = (location && (location as any).state) || {}
    if (s.refresh) {
      api.get(`/api/flows/?candidate=${id}`).then((r) => setFlows(r.data)).catch(() => {})
    }
  }, [id, location])

  if (error) return <div style={{ color: 'red' }}>{error}</div>
  if (!candidate) return <div>Loading...</div>

  return (
    <div>
      <div className="page-header"><h3 style={{ margin: 0 }}>{candidate.full_name || candidate.name || 'Candidate'}</h3></div>
      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div>
            <div className="section-title">Contact</div>
            <div className="detail-row"><strong>Email:</strong><span>{candidate.email || <em className="muted">No email</em>}</span></div>
            <div className="detail-row"><strong>Phone:</strong><span>{candidate.phone || <em className="muted">No phone</em>}</span></div>

            <div style={{ marginTop: 14 }}>
              <div className="section-title">Education</div>
              {candidate.educations && candidate.educations.length ? (
                <div className="list">
                  {candidate.educations.map((e: any, i: number) => (
                    <div className="list-item" key={i}>
                      <div className="list-item-title">{e.school}</div>
                      <div className="list-item-sub">{e.degree} • {e.start_date ? e.start_date.split('-')[0] : ''} - {e.end_date ? e.end_date.split('-')[0] : ''}</div>
                    </div>
                  ))}
                </div>
              ) : (<div className="muted">No education recorded</div>)}
            </div>
          </div>

          <div>
            <div className="section-title">Work Experience</div>
            {candidate.works && candidate.works.length ? (
              <div className="list">
                {candidate.works.map((w: any, i: number) => (
                  <div className="list-item" key={i}>
                    <div className="list-item-title">{w.company}</div>
                    <div className="list-item-sub">{w.position} • {w.start_date || ''} - {w.end_date || 'present'}</div>
                  </div>
                ))}
              </div>
            ) : (<div className="muted">No work experience recorded</div>)}

            <div style={{ marginTop: 18 }}>
              <a href={`/flows/new?candidate=${candidate.id}`} className="btn-primary">Start Flow</a>
            </div>

            <div style={{ marginTop: 12 }}>
              <div className="section-title">Flows</div>
              {flows.length ? (
                <div className="list">
                  {flows.map((f) => (
                    <div key={f.id} className="list-item">
                      <div className="list-item-title">{f.job_posting_display || f.job_posting}</div>
                      <div className="list-item-sub">{f.status_display || f.status} <a style={{ marginLeft: 8 }} className="btn" href={`/activities/new?flow=${f.id}`}>Add Activity</a></div>
                    </div>
                  ))}
                </div>
              ) : (<div className="muted">No flows yet</div>)}
            </div>

            <div style={{ marginTop: 12 }}>
              <div className="section-title">Add Education</div>
              <form className="inline-form" onSubmit={async (e) => {
                e.preventDefault();
                setEduError(null)
                try {
                  await api.post('/api/educations/', { ...eduForm, candidate: id });
                  setEduForm({ school: '', degree: '', start_date: '', end_date: '' });
                  const r = await api.get(`/api/candidates/${id}/`);
                  setCandidate(r.data);
                } catch (err: any) {
                  console.error(err)
                  if (err?.response?.status === 401 || err?.response?.status === 403) setEduError('Bu işlemi gerçekleştirmek için giriş yapmalısınız')
                  else if (err?.response?.data) setEduError(JSON.stringify(err.response.data))
                  else setEduError('Eğitim eklenirken hata oluştu')
                }
              }}>
                <input placeholder="School" value={eduForm.school} onChange={(e) => setEduForm(s => ({ ...s, school: e.target.value }))} />
                <input placeholder="Degree" value={eduForm.degree} onChange={(e) => setEduForm(s => ({ ...s, degree: e.target.value }))} />
                <input type="date" placeholder="Start date" value={eduForm.start_date} onChange={(e) => setEduForm(s => ({ ...s, start_date: e.target.value }))} />
                <input type="date" placeholder="End date" value={eduForm.end_date} onChange={(e) => setEduForm(s => ({ ...s, end_date: e.target.value }))} />
                <button className="btn" type="submit">Add Education</button>
                {eduError && <div style={{ color: 'red', marginTop: 6 }}>{eduError}</div>}
              </form>
            </div>

            <div style={{ marginTop: 12 }}>
              <div className="section-title">Add Work Experience</div>
              <form className="inline-form" onSubmit={async (e) => {
                e.preventDefault();
                setWorkError(null)
                try {
                  await api.post('/api/works/', { ...workForm, candidate: id });
                  setWorkForm({ company: '', position: '', start_date: '', end_date: '' });
                  const r = await api.get(`/api/candidates/${id}/`);
                  setCandidate(r.data);
                } catch (err: any) {
                  console.error(err)
                  if (err?.response?.status === 401 || err?.response?.status === 403) setWorkError('Bu işlemi gerçekleştirmek için giriş yapmalısınız')
                  else if (err?.response?.data) setWorkError(JSON.stringify(err.response.data))
                  else setWorkError('İş tecrübesi eklenirken hata oluştu')
                }
              }}>
                <input placeholder="Company" value={workForm.company} onChange={(e) => setWorkForm(s => ({ ...s, company: e.target.value }))} />
                <input placeholder="Position" value={workForm.position} onChange={(e) => setWorkForm(s => ({ ...s, position: e.target.value }))} />
                <input type="date" placeholder="Start date" value={workForm.start_date} onChange={(e) => setWorkForm(s => ({ ...s, start_date: e.target.value }))} />
                <input type="date" placeholder="End date" value={workForm.end_date} onChange={(e) => setWorkForm(s => ({ ...s, end_date: e.target.value }))} />
                <button className="btn" type="submit">Add Work</button>
                {workError && <div style={{ color: 'red', marginTop: 6 }}>{workError}</div>}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
