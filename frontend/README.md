# Frontend (React + Vite)

This folder contains a minimal scaffold for the recruitment frontend using React + TypeScript + Vite.

Quick start (requires Node 18+):

```powershell
cd frontend
npm install
npm run dev
```

Default dev server: http://localhost:5173

Env vars:
- `VITE_API_BASE` - e.g. `http://127.0.0.1:8888`

Notes:
- The frontend currently stores the access token in memory (for demo). For production use httpOnly cookies.
- CORS must allow the frontend origin in backend settings for local development.
