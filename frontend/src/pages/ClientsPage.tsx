import React, { useEffect, useState } from 'react'
import api from '../api'
import { Link } from 'react-router-dom'

export default function ClientsPage() {
  const [clients, setClients] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [q, setQ] = useState('')
  const [error, setError] = useState<string | null>(null)

  const load = async (search = '') => {
    setLoading(true)
    setError(null)
    try {
      const r = await api.get('/api/clients/', { params: { search } })
      const data = r.data
      if (data && Array.isArray(data)) setClients(data)
      else setClients([])
    } catch (e: any) {
      setError(String(e))
      setClients([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const createCompany = async () => {
    // simple flow: prompt for a name, POST to API, refresh list
    const name = window.prompt('Yeni şirket adı:')
    if (!name || !name.trim()) return
    setLoading(true)
    try {
      const r = await api.post('/api/clients/', { name: name.trim() })
      // if created, reload and try to navigate to detail if id present
      await load()
      const newId = r && r.data && (r.data.id || (r.data && r.data.id === 0 ? 0 : undefined))
      if (newId || newId === 0) {
        window.location.href = `/clients/${newId}`
      }
    } catch (e: any) {
      // format error objects into readable strings
      try {
        const resp = e?.response?.data
        if (resp) setError(typeof resp === 'string' ? resp : JSON.stringify(resp))
        else setError(e?.message || String(e))
      } catch (err) {
        setError(String(e))
      }
    } finally {
      setLoading(false)
    }
  }

  const editCompany = async (id: number, currentName: string) => {
    const name = window.prompt('Şirket adı (düzenle):', currentName)
    if (name === null) return
    if (!name || !name.trim()) return
    try {
      await api.patch(`/api/clients/${id}/`, { name: name.trim() })
      await load()
    } catch (e: any) {
        try {
          const resp = e?.response?.data
          if (resp) setError(typeof resp === 'string' ? resp : JSON.stringify(resp))
          else setError(e?.message || String(e))
        } catch (err) {
          setError(String(e))
        }
    }
  }

  const removeCompany = async (id: number) => {
    const ok = window.confirm('Bu şirketi silmek istediğinizden emin misiniz?')
    if (!ok) return
    try {
      await api.delete(`/api/clients/${id}/`)
      await load()
    } catch (e: any) {
        try {
          const resp = e?.response?.data
          if (resp) setError(typeof resp === 'string' ? resp : JSON.stringify(resp))
          else setError(e?.message || String(e))
        } catch (err) {
          setError(String(e))
        }
    }
  }

  const onSearch = (e: React.FormEvent) => { e.preventDefault(); load(q) }

  return (
    <div>
      <div className="page-header">
        <h3>Şirketler</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <form onSubmit={onSearch} style={{ display: 'flex', gap: 8 }}>
            <input placeholder="Ara (isim)" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="btn-primary" type="submit">Ara</button>
          </form>
          <button className="btn-primary" onClick={createCompany}>+ Yeni Şirket Ekle</button>
        </div>
      </div>
      {loading && <div>Yükleniyor...</div>}
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <div>
        {clients && clients.length ? (
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Şirket Adı</th>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Şirket Detayı</th>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id} className="data-row">
                  <td style={{ padding: '8px 12px' }}>{typeof c.name === 'object' ? (c.name.name || JSON.stringify(c.name)) : String(c.name)}</td>
                  <td style={{ padding: '8px 12px' }}>
                    <Link to={`/clients/${c.id}`} className="btn btn-small">Görüntüle</Link>
                  </td>
                  <td style={{ padding: '8px 12px' }}>
                    <button className="btn btn-small" onClick={() => editCompany(c.id, c.name)}>Düzenle</button>
                    <button className="btn btn-small btn-danger" onClick={() => removeCompany(c.id)} style={{ marginLeft: 8 }}>Kaldır</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="card">{error ? error : 'Şirket bulunamadı'}</div>
        )}
      </div>
    </div>
  )
}
