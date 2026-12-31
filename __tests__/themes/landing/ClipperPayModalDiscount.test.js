import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import ClipperPayModal from '@/themes/landing/components/ClipperPayModal'

describe('ClipperPayModal Referral Discount UI', () => {
  beforeEach(() => {
    localStorage.clear()
    global.fetch = jest.fn()
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('should auto-populate ref and show discounted price when valid ref exists in localStorage', async () => {
    localStorage.setItem('one2notion_ref', 'ONE-AAAAAA11')
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        valid: true,
        discountPercent: 10,
        originalPrice: 269,
        discountPrice: 242.10
      })
    })

    render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('ONE-AAAAAA11')).toBeDefined()
      expect(screen.getByText('242.10')).toBeDefined()
      expect(screen.getByText(/已享 9 折优惠/)).toBeDefined()
      expect(screen.getByText('¥269.00')).toBeDefined()
    })
  })

  it('should intercept self-referral and display amber warning', async () => {
    localStorage.setItem('one2notion_code', 'ONE-SELF0001')

    render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

    const input = screen.getByPlaceholderText(/输入邀请码/)
    fireEvent.change(input, { target: { value: 'ONE-SELF0001' } })

    await waitFor(() => {
      expect(screen.getByText(/无法使用自己的专属码/)).toBeDefined()
      expect(screen.getByText('269.00')).toBeDefined()
    })
  })

  it('should restore original price and show error message when referral code is invalid in DB', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        valid: false,
        error: '邀请码不存在，无优惠'
      })
    })

    render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

    const input = screen.getByPlaceholderText(/输入邀请码/)
    fireEvent.change(input, { target: { value: 'ONE-NOTEXIST' } })

    await waitFor(() => {
      expect(screen.getByText(/邀请码不存在/)).toBeDefined()
      expect(screen.getByText('269.00')).toBeDefined()
    })
  })

  it('should allow clearing the referral code with clear button', async () => {
    localStorage.setItem('one2notion_ref', 'ONE-AAAAAA11')
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        valid: true,
        discountPercent: 10,
        originalPrice: 269,
        discountPrice: 242.10
      })
    })

    render(<ClipperPayModal visible={true} onClose={jest.fn()} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('ONE-AAAAAA11')).toBeDefined()
    })

    const clearBtn = screen.getByRole('button', { name: /移除推荐人|× 移除|清空邀请码|清除/i })
    fireEvent.click(clearBtn)

    await waitFor(() => {
      const input = screen.getByPlaceholderText(/输入邀请码/)
      expect(input.value).toBe('')
      expect(screen.getByText('269.00')).toBeDefined()
    })
  })

  it('should display localized Portuguese error message when referral code is invalid in pt locale', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        valid: false,
        error: '邀请码不存在，无优惠'
      })
    })

    render(<ClipperPayModal visible={true} onClose={jest.fn()} locale='pt' />)

    const input = screen.getByPlaceholderText(/código/i)
    fireEvent.change(input, { target: { value: 'ONE-315615DS' } })

    await waitFor(() => {
      expect(screen.queryByText('邀请码不存在，无优惠')).toBeNull()
      expect(screen.getByText(/código não encontrado|código de convite não encontrado/i)).toBeDefined()
    })
  })

  it('should display localized English error message when referral code is invalid in en locale', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        valid: false,
        error: '邀请码不存在，无优惠'
      })
    })

    render(<ClipperPayModal visible={true} onClose={jest.fn()} locale='en' />)

    const input = screen.getByPlaceholderText(/enter code/i)
    fireEvent.change(input, { target: { value: 'ONE-INVALID0' } })

    await waitFor(() => {
      expect(screen.queryByText('邀请码不存在，无优惠')).toBeNull()
      expect(screen.getByText(/referral code not found/i)).toBeDefined()
    })
  })
})
