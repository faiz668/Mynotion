import React from 'react'
import { render, screen } from '@testing-library/react'
import Footer from '@/themes/landing/components/Footer'

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    isDarkMode: false
  }),
  getGlobalSnapshot: () => ({})
}))

describe('themes/landing - Footer Component', () => {
  it('renders help link with default official clipper-help URL and external target', () => {
    render(<Footer />)
    const helpLink = screen.getByText('使用帮助')
    expect(helpLink).toBeInTheDocument()
    expect(helpLink).toHaveAttribute('href', 'https://way.one2agi.com/clipper-help')
    expect(helpLink).toHaveAttribute('target', '_blank')
    expect(helpLink).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('renders privacy policy and terms of service links correctly', () => {
    render(<Footer />)
    const privacyLink = screen.getByText('隐私政策')
    expect(privacyLink).toHaveAttribute('href', 'https://way.one2agi.com/clipper-privacy')
    expect(privacyLink).toHaveAttribute('target', '_blank')

    const termsLink = screen.getByText('服务条款')
    expect(termsLink).toHaveAttribute('href', 'https://way.one2agi.com/clipper-terms')
    expect(termsLink).toHaveAttribute('target', '_blank')
  })
})
