import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import JobsPage from './pages/JobsPage'
import JobDetail from './pages/JobDetail'
import JobCreate from './pages/JobCreate'
import CandidatesPage from './pages/CandidatesPage'
import CandidateDetail from './pages/CandidateDetail'
import CVUpload from './pages/CVUpload'
import CandidateCreate from './pages/CandidateCreate'
import FlowCreate from './pages/FlowCreate'
import ActivityCreate from './pages/ActivityCreate'
import FlowsPage from './pages/FlowsPage'
import FlowDetail from './pages/FlowDetail'
import JobEdit from './pages/JobEdit'
import ClientsPage from './pages/ClientsPage'
import ClientDetail from './pages/ClientDetail'
import ReportsPage from './pages/ReportsPage'
import ProfilePage from './pages/ProfilePage'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import './styles.css'
import { AuthProvider } from './state/auth'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Layout><h2>Welcome to Recruitment App</h2></Layout>} />
          <Route path="/jobs" element={<RequireAuth><Layout><JobsPage /></Layout></RequireAuth>} />
          <Route path="/jobs/new" element={<RequireAuth><Layout><JobCreate /></Layout></RequireAuth>} />
          <Route path="/jobs/:id" element={<RequireAuth><Layout><JobDetail /></Layout></RequireAuth>} />
          <Route path="/jobs/:id/edit" element={<RequireAuth><Layout><JobEdit /></Layout></RequireAuth>} />
          <Route path="/candidates" element={<RequireAuth><Layout><CandidatesPage /></Layout></RequireAuth>} />
          <Route path="/candidates/new" element={<RequireAuth><Layout><CandidateCreate /></Layout></RequireAuth>} />
          <Route path="/candidates/:id" element={<RequireAuth><Layout><CandidateDetail /></Layout></RequireAuth>} />
          <Route path="/flows/new" element={<RequireAuth><Layout><FlowCreate /></Layout></RequireAuth>} />
          <Route path="/flows" element={<RequireAuth><Layout><FlowsPage /></Layout></RequireAuth>} />
          <Route path="/flows/:id" element={<RequireAuth><Layout><FlowDetail /></Layout></RequireAuth>} />
          <Route path="/activities/new" element={<RequireAuth><Layout><ActivityCreate /></Layout></RequireAuth>} />
          <Route path="/clients" element={<RequireAuth><Layout><ClientsPage /></Layout></RequireAuth>} />
          <Route path="/clients/:id" element={<RequireAuth><Layout><ClientDetail /></Layout></RequireAuth>} />
          <Route path="/reports" element={<RequireAuth><Layout><ReportsPage /></Layout></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><Layout><ProfilePage /></Layout></RequireAuth>} />
          <Route path="/cvs" element={<RequireAuth><Layout><CVUpload /></Layout></RequireAuth>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
