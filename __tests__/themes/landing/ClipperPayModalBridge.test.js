import React from 'react'
import { render, screen, act } from '@testing-library/react'
import ClipperPayModal, { deriveUserCode } from '@/themes/landing/components/ClipperPayModal'

jest.mock('qrcode', () => ({
  toCanvas: jest.fn()
}))

jest.mock('@/components/NotionPage', () => {
  return function MockNotionPage() {
    return <div data-testid="mock-notion-page" />
  }
})

describe('ClipperPayModal Injected Provider Handshake', () => {
  beforeEach(() => {
    localStorage.clear()
    window.location.search = ''
  })

  it('detects extension broadcast and locks deterministic userCode and uid', async () => {
    render(
      <ClipperPayModal
        visible={true}
        onClose={jest.fn()}
      />
    )

    // Simulate extension broadcast message
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            source: 'ONE2NOTION_EXTENSION',
            type: 'IDENTITY_BROADCAST',
            data: {
              installed: true,
              isLoggedIn: true,
              uid: '27dd872b-594c-81c3-af22-000219f4599f',
              email: 'test@example.com',
              userCode: 'ONE-2BB66A74'
            }
          }
        })
      )
    })

    expect(screen.getByText(/ONE-2BB66A74/i)).toBeInTheDocument()
    expect(screen.getByText(/已与扩展绑定/i)).toBeInTheDocument()
    expect(screen.getByText(/test@example.com/i)).toBeInTheDocument()
    expect(localStorage.getItem('one2notion_uid')).toBe('27dd872b-594c-81c3-af22-000219f4599f')
    expect(localStorage.getItem('one2notion_code')).toBe('ONE-2BB66A74')
  })

  it('clears self-referral when extension userCode matches stored referral code', async () => {
    localStorage.setItem('one2notion_ref', 'ONE-2BB66A74')

    render(
      <ClipperPayModal
        visible={true}
        onClose={jest.fn()}
      />
    )

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            source: 'ONE2NOTION_EXTENSION',
            type: 'IDENTITY_BROADCAST',
            data: {
              installed: true,
              isLoggedIn: true,
              uid: '27dd872b-594c-81c3-af22-000219f4599f',
              email: 'test@example.com',
              userCode: 'ONE-2BB66A74'
            }
          }
        })
      )
    })

    // Referral code matching buyer's code must be cleared
    expect(localStorage.getItem('one2notion_ref')).toBeNull()
  })

  it('sends PING to window upon modal becoming visible', async () => {
    const postMessageSpy = jest.spyOn(window, 'postMessage')

    render(
      <ClipperPayModal
        visible={true}
        onClose={jest.fn()}
      />
    )

    expect(postMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'ONE2NOTION_CASHIER',
        type: 'PING'
      }),
      '*'
    )

    postMessageSpy.mockRestore()
  })
})
