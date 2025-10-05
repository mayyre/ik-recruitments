import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LoginPage from '../pages/LoginPage'
import { AuthProvider } from '../state/auth'

test('login page renders', () => {
  render(
    <AuthProvider>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AuthProvider>
  )
  // component uses "Sign in" heading and button
  expect(screen.getByRole('heading', { name: /sign in/i })).toBeTruthy()
})
