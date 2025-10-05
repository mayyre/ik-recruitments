import React, { useEffect, useState } from 'react'
import api from '../api'
import { useParams, Link } from 'react-router-dom'

export default function ClientDetail(){
  const { id } = useParams()
  const [client, setClient] = useState<any | null>(null)
  useEffect(()=>{
    if(!id) return
    api.get(`/api/clients/${id}/`).then(r=>setClient(r.data)).catch(()=>setClient(null))
  }, [id])

  if(client === null) return <div>Yükleniyor...</div>
  if(!client) return <div style={{ color: 'red' }}>Şirket bulunamadı</div>

  return (
    <div>
      <div className="page-header">
        <h3>Şirket: {client.name}</h3>
        <div>
          {/* Removed admin edit link as requested */}
        </div>
      </div>
      <div className="card">
        <div><strong>Ad:</strong> {client.name}</div>
        <div style={{ marginTop: 8 }}><strong>ID:</strong> {client.id}</div>
      </div>
      <div style={{ marginTop: 12 }}>
        <Link to="/clients" className="btn">Geri</Link>
      </div>
    </div>
  )
}
