import axios from 'axios'

const base = import.meta.env.VITE_API_BASE || ''

const api = axios.create({
  baseURL: base,
})

// attach token from localStorage (persisted)
api.interceptors.request.use((config) => {
  let token: string | null = null
  try {
    token = localStorage.getItem('accessToken')
  } catch {}
  if (token) {
    config.headers = config.headers || {}
    config.headers['Authorization'] = `Bearer ${token}`
  }
  return config
})

// response interceptor to attempt refresh on 401
let isRefreshing = false
let subscribers: Array<(token: string | null) => void> = []

const subscribeTokenRefresh = (cb: (token: string | null) => void) => {
  subscribers.push(cb)
}

const onRefreshed = (token: string | null) => {
  subscribers.forEach((cb) => cb(token))
  subscribers = []
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const originalRequest = err.config
    if (err.response && err.response.status === 401 && !originalRequest._retry) {
      // if a refresh is already happening, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh(async (token) => {
            if (!token) return reject(new Error('Failed to refresh token'))
            originalRequest.headers = originalRequest.headers || {}
            originalRequest.headers['Authorization'] = `Bearer ${token}`
            try {
              const resp = await api(originalRequest)
              resolve(resp)
            } catch (e) {
              reject(e)
            }
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true
      try {
        let refresh: string | null = null
        try {
          refresh = localStorage.getItem('refreshToken')
        } catch {}
        if (!refresh) throw new Error('No refresh token')
        const r = await axios.post((base || '') + '/api/auth/token/refresh/', { refresh })
        const newAccess = r.data.access
        try {
          localStorage.setItem('accessToken', newAccess)
        } catch {}
        ;(window as any).accessToken = newAccess
        onRefreshed(newAccess)
        isRefreshing = false
        originalRequest.headers = originalRequest.headers || {}
        originalRequest.headers['Authorization'] = `Bearer ${newAccess}`
        return api(originalRequest)
      } catch (e) {
        onRefreshed(null)
        isRefreshing = false
        // clear tokens from storage
        try {
          localStorage.removeItem('accessToken')
          localStorage.removeItem('refreshToken')
        } catch {}
        ;(window as any).accessToken = null
        throw e
      }
    }
    throw err
  }
)

export default api
