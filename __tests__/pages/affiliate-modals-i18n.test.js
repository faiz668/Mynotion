import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

import ForgotPwdModal from '@/components/affiliate/modals/ForgotPwdModal'
import InitPwdModal from '@/components/affiliate/modals/InitPwdModal'
import ChangePwdModal from '@/components/affiliate/modals/ChangePwdModal'
import ConfirmWithdrawModal from '@/components/affiliate/modals/ConfirmWithdrawModal'
import { SUPPORTED_LOCALES, AFFILIATE_LOCALES } from '@/components/affiliate/locales'

describe('Affiliate Modals 6-Language Localization (TDD)', () => {
  describe('ForgotPwdModal Localization', () => {
    test.each(SUPPORTED_LOCALES)(
      'renders correctly in %s with localized title, labels, and buttons',
      (loc) => {
        const expected = AFFILIATE_LOCALES[loc].forgotModal
        const { unmount } = render(<ForgotPwdModal isOpen={true} locale={loc} />)

        expect(screen.getByRole('heading', { level: 3, name: expected.title })).toBeInTheDocument()
        expect(screen.getByText(expected.subtitle)).toBeInTheDocument()
        expect(screen.getByPlaceholderText(expected.accountPlaceholder)).toBeInTheDocument()
        expect(screen.getByPlaceholderText(expected.codePlaceholder)).toBeInTheDocument()
        expect(screen.getByPlaceholderText(expected.newPwdPlaceholder)).toBeInTheDocument()
        expect(screen.getByPlaceholderText(expected.confirmPwdPlaceholder)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: expected.sendCode })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: expected.submitBtn })).toBeInTheDocument()

        unmount()
      }
    )

    test('supports backward-compatible lang="en" prop when locale is omitted', () => {
      const { unmount } = render(<ForgotPwdModal isOpen={true} lang="en" />)
      expect(screen.getByRole('heading', { level: 3, name: 'Reset Withdrawal Password' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Send Code' })).toBeInTheDocument()
      unmount()
    })

    test('validates inputs with localized toast messages', () => {
      const showToast = jest.fn()
      render(<ForgotPwdModal isOpen={true} locale="ja" showToast={showToast} />)

      // 1. Click send code without account
      const sendBtn = screen.getByRole('button', { name: AFFILIATE_LOCALES.ja.forgotModal.sendCode })
      fireEvent.click(sendBtn)
      expect(showToast).toHaveBeenCalledWith(AFFILIATE_LOCALES.ja.forgotModal.errEmptyAccount, 'error')

      // 2. Click submit without account
      const submitBtn = screen.getByRole('button', { name: AFFILIATE_LOCALES.ja.forgotModal.submitBtn })
      fireEvent.click(submitBtn)
      expect(showToast).toHaveBeenCalledWith(AFFILIATE_LOCALES.ja.forgotModal.errEmptyAccount, 'error')
    })
  })

  describe('InitPwdModal Localization', () => {
    test.each(SUPPORTED_LOCALES)(
      'renders correctly in %s with localized title, placeholders, and buttons',
      (loc) => {
        const expected = AFFILIATE_LOCALES[loc].initModal
        const { unmount } = render(
          <InitPwdModal
            isOpen={true}
            locale={loc}
            authData={{ email: 'tester@example.com', user_code: 'ONE-TEST' }}
          />
        )

        expect(screen.getByRole('heading', { level: 3, name: expected.title })).toBeInTheDocument()
        expect(screen.getByText(expected.subtitle)).toBeInTheDocument()
        expect(screen.getByPlaceholderText(expected.pwdPlaceholder)).toBeInTheDocument()
        expect(screen.getByPlaceholderText(expected.confirmPlaceholder)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: expected.submitBtn })).toBeInTheDocument()

        unmount()
      }
    )

    test('supports backward-compatible lang="en" prop when locale is omitted', () => {
      const { unmount } = render(<InitPwdModal isOpen={true} lang="en" />)
      expect(screen.getByRole('heading', { level: 3, name: 'Set Withdrawal Password' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Confirm Setup' })).toBeInTheDocument()
      unmount()
    })

    test('validates empty inputs with localized toast in Portuguese', async () => {
      const showToast = jest.fn()
      render(<InitPwdModal isOpen={true} locale="pt" showToast={showToast} />)

      const submitBtn = screen.getByRole('button', { name: AFFILIATE_LOCALES.pt.initModal.submitBtn })
      fireEvent.click(submitBtn)
      expect(showToast).toHaveBeenCalledWith(AFFILIATE_LOCALES.pt.initModal.errEmptyPwd, 'error')
    })
  })

  describe('ChangePwdModal Localization', () => {
    test.each(SUPPORTED_LOCALES)(
      'renders normal step correctly in %s',
      (loc) => {
        const expected = AFFILIATE_LOCALES[loc].changeModal
        const { unmount } = render(<ChangePwdModal isOpen={true} locale={loc} />)

        expect(screen.getByRole('heading', { level: 3, name: expected.title })).toBeInTheDocument()
        expect(screen.getByPlaceholderText(expected.oldPwdPlaceholder)).toBeInTheDocument()
        expect(screen.getByPlaceholderText(expected.newPwdPlaceholder)).toBeInTheDocument()
        expect(screen.getByPlaceholderText(expected.confirmPlaceholder)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: expected.submitBtn })).toBeInTheDocument()
        expect(screen.getByText(expected.forgotOldPwd)).toBeInTheDocument()

        unmount()
      }
    )

    test('renders OTP step localized upon clicking forgot old password', async () => {
      global.fetch = jest.fn().mockRejectedValueOnce(new Error('network error'))

      const { unmount } = render(<ChangePwdModal isOpen={true} locale="ja" />)

      const forgotLink = screen.getByText(AFFILIATE_LOCALES.ja.changeModal.forgotOldPwd)
      fireEvent.click(forgotLink)

      expect(screen.getByRole('heading', { level: 3, name: AFFILIATE_LOCALES.ja.changeModal.otpTitle })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: AFFILIATE_LOCALES.ja.changeModal.sendingOtp })).toBeInTheDocument()

      await waitFor(() => {
        expect(screen.getByRole('button', { name: AFFILIATE_LOCALES.ja.changeModal.sendOtp })).toBeInTheDocument()
      })
      expect(screen.getByRole('button', { name: AFFILIATE_LOCALES.ja.changeModal.submitResetBtn })).toBeInTheDocument()

      unmount()
    })

    test('supports backward-compatible lang="en" prop when locale is omitted', () => {
      const { unmount } = render(<ChangePwdModal isOpen={true} lang="en" />)
      expect(screen.getByRole('heading', { level: 3, name: 'Change Withdrawal Password' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Confirm Change' })).toBeInTheDocument()
      unmount()
    })

    test('validates empty inputs with localized toast in Korean', () => {
      const showToast = jest.fn()
      render(<ChangePwdModal isOpen={true} locale="ko" showToast={showToast} />)

      const submitBtn = screen.getByRole('button', { name: AFFILIATE_LOCALES.ko.changeModal.submitBtn })
      fireEvent.click(submitBtn)
      expect(showToast).toHaveBeenCalledWith(AFFILIATE_LOCALES.ko.changeModal.errEmpty, 'error')
    })
  })

  describe('ConfirmWithdrawModal Localization', () => {
    const expectedTitles = {
      'zh-CN': '确认出款与安全验密',
      'zh-TW': '確認出款與安全驗密',
      en: 'Confirm Payout & Security Verification',
      ja: '出金確認とセキュリティ認証',
      ko: '출금 확인 및 보안 인증',
      pt: 'Confirmar Saque e Verificação de Segurança'
    }

    const expectedSubmitBtns = {
      'zh-CN': '确认申请提现',
      'zh-TW': '確認申請提現',
      en: 'Confirm Payout',
      ja: '出金申請を確定',
      ko: '출금 신청 확인',
      pt: 'Confirmar Saque'
    }

    test.each(SUPPORTED_LOCALES)(
      'renders correctly in %s with localized title and submit button',
      (loc) => {
        const { unmount } = render(
          <ConfirmWithdrawModal
            isOpen={true}
            locale={loc}
            withdrawAmount="50.00"
            payoutType="alipay"
            payoutAccount="test@example.com"
          />
        )

        expect(screen.getByRole('heading', { level: 3, name: expectedTitles[loc] })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: expectedSubmitBtns[loc] })).toBeInTheDocument()

        unmount()
      }
    )

    test('displays Wise vs Alipay payout channel localized in English and Japanese', () => {
      const { unmount } = render(
        <ConfirmWithdrawModal
          isOpen={true}
          locale="en"
          payoutType="wise"
          payoutAccount="wise-user@example.com"
        />
      )
      expect(screen.getByText('Wise Wire Transfer')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Confirm Payout' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
      unmount()

      render(
        <ConfirmWithdrawModal
          isOpen={true}
          locale="ja"
          payoutType="wise"
          payoutAccount="wise-user@example.com"
        />
      )
      expect(screen.getByText('Wise 国際電信送金')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '出金申請を確定' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'キャンセル' })).toBeInTheDocument()
    })

    test('supports backward-compatible lang="en" prop when locale is omitted', () => {
      const { unmount } = render(<ConfirmWithdrawModal isOpen={true} lang="en" />)
      expect(screen.getByRole('heading', { level: 3, name: 'Confirm Payout & Security Verification' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Confirm Payout' })).toBeInTheDocument()
      unmount()
    })

    test('validates empty password with localized error message in Japanese', () => {
      const showToast = jest.fn()
      render(
        <ConfirmWithdrawModal
          isOpen={true}
          locale="ja"
          showToast={showToast}
          withdrawAmount="100.00"
        />
      )

      const input = screen.getByPlaceholderText('設定した出金パスワードを入力')
      fireEvent.change(input, { target: { value: '   ' } })
      const form = input.closest('form')
      fireEvent.submit(form)

      expect(showToast).toHaveBeenCalledWith('出金セキュリティパスワードを入力してください', 'error')
    })

    test('renders inline self-healing reset button in error banner when withdrawal is locked', async () => {
      const onForgotPassword = jest.fn()
      const onClose = jest.fn()
      const onConfirm = jest.fn().mockRejectedValueOnce(new Error('提现密码连续输错已达上限 (5 次)，账号提现已临时锁定，请通过注册邮箱验证码找回重置'))

      render(
        <ConfirmWithdrawModal
          isOpen={true}
          locale="zh-CN"
          onConfirm={onConfirm}
          onForgotPassword={onForgotPassword}
          onClose={onClose}
        />
      )

      const input = screen.getByPlaceholderText('请输入您设置的提现密码')
      fireEvent.change(input, { target: { value: 'WrongPassword123' } })
      fireEvent.submit(input.closest('form'))

      expect(await screen.findByText(/账号提现已临时锁定/)).toBeInTheDocument()

      const resetBtn = screen.getByRole('button', { name: /立即通过注册邮箱找回/ })
      expect(resetBtn).toBeInTheDocument()

      fireEvent.click(resetBtn)
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onForgotPassword).toHaveBeenCalledTimes(1)
    })

    test('renders localized locked error banner and self-healing button in English', async () => {
      const onForgotPassword = jest.fn()
      const onClose = jest.fn()
      const onConfirm = jest.fn().mockRejectedValueOnce(new Error('提现密码连续输错已达上限 (5 次)，账号提现已临时锁定，请通过注册邮箱验证码找回重置'))

      render(
        <ConfirmWithdrawModal
          isOpen={true}
          locale="en"
          onConfirm={onConfirm}
          onForgotPassword={onForgotPassword}
          onClose={onClose}
        />
      )

      const input = screen.getByPlaceholderText('Enter your withdrawal password')
      fireEvent.change(input, { target: { value: 'WrongPassword123' } })
      fireEvent.submit(input.closest('form'))

      expect(await screen.findByText(/Withdrawal locked after 5 consecutive failed attempts/)).toBeInTheDocument()

      const resetBtn = screen.getByRole('button', { name: /Reset via Email OTP/ })
      expect(resetBtn).toBeInTheDocument()

      fireEvent.click(resetBtn)
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onForgotPassword).toHaveBeenCalledTimes(1)
    })

    test('renders security banner and OTP verification inputs when isAccountChanged is true', async () => {
      const onConfirm = jest.fn()
      const showToast = jest.fn()

      render(
        <ConfirmWithdrawModal
          isOpen={true}
          locale="zh-CN"
          isAccountChanged={true}
          onConfirm={onConfirm}
          showToast={showToast}
        />
      )

      expect(screen.getByText('🛡️ 检测到收款账户发生变动，需验证您的注册邮箱')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('请输入 6 位数字验证码')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '获取验证码' })).toBeInTheDocument()

      const pwdInput = screen.getByPlaceholderText('请输入您设置的提现密码')
      fireEvent.change(pwdInput, { target: { value: 'ValidPassword123' } })

      // Try submit without OTP
      fireEvent.submit(pwdInput.closest('form'))
      expect(showToast).toHaveBeenCalledWith('请输入邮箱验证码', 'error')
      expect(onConfirm).not.toHaveBeenCalled()

      // Fill OTP and submit
      const otpInput = screen.getByPlaceholderText('请输入 6 位数字验证码')
      fireEvent.change(otpInput, { target: { value: '123456' } })
      fireEvent.submit(pwdInput.closest('form'))
      expect(onConfirm).toHaveBeenCalledWith('ValidPassword123', '123456')
    })
  })
})

