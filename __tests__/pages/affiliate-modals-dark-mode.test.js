import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import path from 'path'

import ConfirmWithdrawModal from '@/components/affiliate/modals/ConfirmWithdrawModal'
import InitPwdModal from '@/components/affiliate/modals/InitPwdModal'
import tailwindConfig from '@/tailwind.config'

describe('Affiliate Modals Dark Mode Contrast & Tailwind Purge Coverage (TDD)', () => {
  describe('Tailwind Config JSX Purge Coverage', () => {
    test('tailwind.config.js content includes .jsx/.tsx file patterns for components', () => {
      const content = tailwindConfig.content || []
      const componentsRule = content.find((c) => c.includes('components'))
      expect(componentsRule).toBeDefined()
      // Must match .jsx files so classes in ConfirmWithdrawModal.jsx etc are not purged
      expect(componentsRule).toMatch(/\{.*jsx.*\}|\.jsx/)
    })

    test('tailwind.config.js content includes .jsx/.tsx file patterns for pages', () => {
      const content = tailwindConfig.content || []
      const pagesRule = content.find((c) => c.includes('pages'))
      expect(pagesRule).toBeDefined()
      expect(pagesRule).toMatch(/\{.*jsx.*\}|\.jsx/)
    })
  })

  describe('ConfirmWithdrawModal Dark Mode Contrast', () => {
    test('renders withdrawal summary card with high-contrast dark mode surface and border classes', () => {
      const { container } = render(
        <ConfirmWithdrawModal
          isOpen={true}
          withdrawAmount={66}
          estimatedCny="444.47"
          payoutType="alipay"
          payoutAccount="test@alipay.com"
          payoutName="Zhang San"
        />
      )

      // Find the summary card container
      const summaryCard = container.querySelector('[data-testid="withdraw-summary-card"]') || container.querySelector('.rounded-2xl.p-4')
      expect(summaryCard).toBeInTheDocument()

      // High contrast dark mode classes: no glare white on dark, uses dark:bg-black/40 or dark:bg-zinc-900 with clear border
      const className = summaryCard.className
      expect(className).toContain('dark:bg-black/40')
      expect(className).toContain('dark:border-white/10')
    })

    test('renders amount, channel, and account with high-contrast text classes for dark mode', () => {
      const { container } = render(
        <ConfirmWithdrawModal
          isOpen={true}
          withdrawAmount={66}
          estimatedCny="444.47"
          payoutType="alipay"
          payoutAccount="test@alipay.com"
          payoutName="Zhang San"
        />
      )

      const amountVal = screen.getByText(/\$66\.00 USD/)
      expect(amountVal.className).toContain('dark:text-white')

      // Labels should have clear visibility (not washed out text-gray-400 on white)
      const label = screen.getByText('申请提现金额：')
      expect(label.className).toContain('dark:text-zinc-300')
    })

    test('renders password input with clear dark mode container background, border and text', () => {
      render(
        <ConfirmWithdrawModal
          isOpen={true}
          withdrawAmount={66}
        />
      )

      const pwdInput = screen.getByPlaceholderText('请输入您设置的提现密码')
      expect(pwdInput.className).toContain('dark:bg-black/30')
      expect(pwdInput.className).toContain('dark:border-zinc-700')
      expect(pwdInput.className).toContain('dark:text-white')
    })

    test('submit button has clear disabled styling without muddy opacity-50 in dark mode', () => {
      render(
        <ConfirmWithdrawModal
          isOpen={true}
          withdrawAmount={66}
        />
      )

      const submitBtn = screen.getByRole('button', { name: '确认申请提现' })
      expect(submitBtn.className).toContain('dark:disabled:bg-zinc-800')
      expect(submitBtn.className).toContain('dark:disabled:text-zinc-600')
      expect(submitBtn.className).not.toContain('disabled:opacity-50')
    })
  })

  describe('InitPwdModal Dark Mode Contrast', () => {
    test('renders account info card with high-contrast dark surface and crisp text', () => {
      const { container } = render(
        <InitPwdModal
          isOpen={true}
          authData={{ email: 'creator@example.com', user_code: 'ONE-TEST' }}
        />
      )

      const infoCard = container.querySelector('[data-testid="init-account-card"]') || container.querySelector('.rounded-2xl.p-3\\.5')
      expect(infoCard).toBeInTheDocument()
      expect(infoCard.className).toContain('dark:bg-black/40')
      expect(infoCard.className).toContain('dark:border-white/10')
    })
  })
})
