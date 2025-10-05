import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import CandidateCreate from '../pages/CandidateCreate'
import { AuthProvider } from '../state/auth'

test('candidate create renders', () => {
  render(
    <AuthProvider>
      <MemoryRouter>
        <CandidateCreate />
      </MemoryRouter>
    </AuthProvider>
  )
  expect(screen.getByRole('heading', { name: /create candidate/i })).toBeTruthy()
})
