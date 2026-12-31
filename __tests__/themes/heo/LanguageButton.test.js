import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import LanguageButton from '@/themes/heo/components/LanguageButton'
import BLOG from '@/blog.config'

const mockPush = jest.fn()
const mockUseRouter = jest.fn()
jest.mock('next/router', () => ({
  useRouter: () => mockUseRouter()
}))

describe('themes/heo - LanguageButton Component', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders "EN" when on Chinese route and switches to English on click', () => {
    mockUseRouter.mockReturnValue({
      asPath: '/clipper-privacy',
      locale: 'zh-CN',
      push: mockPush
    })

    render(<LanguageButton />)
    expect(screen.getByText('EN')).toBeInTheDocument()

    const button = screen.getByRole('button')
    fireEvent.click(button)

    expect(mockPush).toHaveBeenCalledWith(
      '/clipper-privacy',
      '/clipper-privacy',
      { locale: 'en' }
    )
  })

  it('renders "中" when on English route and switches to Chinese (defaultLocale) on click', () => {
    mockUseRouter.mockReturnValue({
      asPath: '/en/clipper-privacy',
      locale: 'en',
      push: mockPush
    })

    render(<LanguageButton />)
    expect(screen.getByText('中')).toBeInTheDocument()

    const button = screen.getByRole('button')
    fireEvent.click(button)

    expect(mockPush).toHaveBeenCalledWith(
      '/clipper-privacy',
      '/clipper-privacy',
      { locale: BLOG.LANG || 'zh-CN' }
    )
  })

  it('handles query parameters and hash anchors correctly when switching from English to Chinese', () => {
    mockUseRouter.mockReturnValue({
      asPath: '/en/clipper-privacy?tab=1#section2',
      locale: 'en',
      push: mockPush
    })

    render(<LanguageButton />)
    const button = screen.getByRole('button')
    fireEvent.click(button)

    expect(mockPush).toHaveBeenCalledWith(
      '/clipper-privacy?tab=1#section2',
      '/clipper-privacy?tab=1#section2',
      { locale: BLOG.LANG || 'zh-CN' }
    )
  })
})
