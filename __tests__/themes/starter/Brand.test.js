import React from 'react'
import { render, screen } from '@testing-library/react'
import Brand from '@/themes/starter/components/Brand'
import { StarterLangProvider } from '@/themes/starter/i18n'

describe('starter Brand component vector icons and bilingual content', () => {
  it('renders all four ecosystem items with vector SVG icons and no raw emojis', () => {
    const { container } = render(
      <StarterLangProvider initialLang="zh">
        <Brand />
      </StarterLangProvider>
    )

    // Check title
    expect(screen.getByText('打通多端零散信息，构建无缝自运行的个人中枢')).toBeInTheDocument()

    // Check 4 item titles
    expect(screen.getByText('手机闪念秒级入库')).toBeInTheDocument()
    expect(screen.getByText('微信读书自动沉淀')).toBeInTheDocument()
    expect(screen.getByText('AI 智能助理与自动化')).toBeInTheDocument()
    expect(screen.getByText('100% 数据私有与多端同步')).toBeInTheDocument()

    // Verify 4 SVG vector icons exist
    const svgs = container.querySelectorAll('svg')
    expect(svgs.length).toBe(4)

    // Verify raw emojis are completely replaced and not in document
    expect(screen.queryByText('⚡')).not.toBeInTheDocument()
    expect(screen.queryByText('📖')).not.toBeInTheDocument()
    expect(screen.queryByText('🤖')).not.toBeInTheDocument()
    expect(screen.queryByText('🔒')).not.toBeInTheDocument()
  })

  it('renders bilingual content in English mode', () => {
    render(
      <StarterLangProvider initialLang="en">
        <Brand />
      </StarterLangProvider>
    )

    expect(screen.getByText('Connect fragmented apps into a single self-operating life hub')).toBeInTheDocument()
    expect(screen.getByText('Instant Mobile Quick-Capture')).toBeInTheDocument()
    expect(screen.getByText('Auto Reading Notes Sync')).toBeInTheDocument()
    expect(screen.getByText('AI Assistant & Automation')).toBeInTheDocument()
    expect(screen.getByText('100% Private & Cross-Device')).toBeInTheDocument()
  })
})
