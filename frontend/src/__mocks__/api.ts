const api = {
  get: async (url:string, opts?:any) => {
    if (url === '/api/profile/') return { data: { username: 'test', email: 't@example.com', allowed_clients: [] } }
    if (url === '/api/cvs/') return { data: [] }
    return { data: [] }
  },
  post: async () => ({ data: {} }),
}
export default api
