import React, { useEffect, useState } from 'react'
import api from '../api'

export default function ReportsPage(){
  const [files, setFiles] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loadingDownload, setLoadingDownload] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(()=>{
    api.get('/api/reports/').then(r=> setFiles(r.data.files || [])).catch(e=> setError(String(e)))
  }, [])

  const download = async (name: string) => {
    try{
      setLoadingDownload(name)
      const resp = await api.get('/api/reports/download/', { params: { name }, responseType: 'blob' })
      const blob = new Blob([resp.data], { type: resp.headers['content-type'] || 'application/octet-stream' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = name
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
    }catch(e){
      setError(String(e))
    }finally{
      setLoadingDownload(null)
    }
  }

  if (error) return <div style={{ color: 'red' }}>{error}</div>
  return (
    <div>
      <h3>Raporlar</h3>
      <div className="card">
        {files.length ? (
          <div className="data-table card">
            <table>
              <thead>
                <tr>
                  <th>Dosya</th>
                  <th style={{ width: 160 }}>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {files.map((f, i) => (
                  <tr key={i} className={selected === f ? 'selected-row' : ''} onClick={() => setSelected(f)}>
                    <td style={{ padding: '12px' }}>{f}</td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <button className="btn btn-small" title="İndir" onClick={(e) => { e.stopPropagation(); download(f) }} disabled={loadingDownload===f}>
                        {loadingDownload===f ? 'İndiriliyor...' : (
                          <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M8 11l4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M21 21H3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                            İndir
                          </span>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (<div className="muted">Rapor bulunamadı</div>)}
      </div>
    </div>
  )
}
