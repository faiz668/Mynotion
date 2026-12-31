/* eslint-disable react/no-unescaped-entities */
import { useState } from 'react'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import { useStarterLang } from '../i18n'

/**
 * 常见问题解答 (FAQ) - 手风琴折叠展开式 (Accordion)
 * 包含全面的新手指南、买断理由、发货激活、退款政策、版本差异、Notion会员要求与发票政策
 */
export const FAQ = props => {
  const config = props?.NOTION_CONFIG || CONFIG
  const { t, isEn, dict } = useStarterLang()
  const starterConfig = (key, defaultVal) => {
    return siteConfig(key, defaultVal, config)
  }

  // 管理当前展开的问答项 (默认展开第 1 项)
  const [openIndex, setOpenIndex] = useState(0)

  const toggleFAQ = index => {
    setOpenIndex(openIndex === index ? -1 : index)
  }

  if (!starterConfig('STARTER_FAQ_ENABLE', true)) {
    return null
  }

  const rawTag = starterConfig('STARTER_FAQ_TAG', '')
  const isDefaultTag =
    !rawTag ||
    rawTag === '常见疑问与安心保障' ||
    rawTag === 'Clarity & Guarantees'
  const tag = isDefaultTag
    ? t('faq.tag', isEn ? 'Clarity & Guarantees' : '常见疑问与安心保障')
    : rawTag

  const rawTitle = starterConfig('STARTER_FAQ_TITLE', '')
  const isDefaultTitle =
    !rawTitle ||
    rawTitle === '常见疑问与安心保障' ||
    rawTitle === '常见问题解答' ||
    rawTitle === 'Frequently Asked Questions' ||
    rawTitle === 'Clarity & Guarantees'
  const title = isDefaultTitle
    ? t('faq.title', isEn ? 'Frequently Asked Questions' : '常见问题解答')
    : rawTitle

  const rawText1 = starterConfig('STARTER_FAQ_TEXT_1', '')
  const isDefaultText1 =
    !rawText1 ||
    rawText1 === '购买与使用前，您可能关心的所有问题' ||
    rawText1 === 'Everything you need to know before getting started'
  const subtitle = isDefaultText1
    ? t(
        'faq.subtitle',
        isEn
          ? 'Everything you need to know before getting started'
          : '购买与使用前，您可能关心的所有问题'
      )
    : rawText1

  const rawText2 = starterConfig('STARTER_FAQ_TEXT_2', '')
  const isDefaultText2 =
    !rawText2 ||
    rawText2 === '15分钟速通、零基础可用、数据100%私密与终身正版保障' ||
    rawText2 ===
      '15-min onboarding, zero learning curve, 100% data privacy & lifetime access'
  const desc = isDefaultText2
    ? t(
        'faq.desc',
        isEn
          ? '15-min onboarding, zero learning curve, 100% data privacy & lifetime access'
          : '15分钟速通、零基础可用、数据100%私密与终身正版保障'
      )
    : rawText2

  const defaultFaqs = [
    {
      q: '新手能用吗（没用过 Notion）？',
      a: '完全可以。您无需具备任何复杂数据库或公式编写经验。同时附赠视频教程与图文操作手册，每一步都有明确指引，跟着操作即可完整跑通全流程。'
    },
    {
      q: '发货方式与如何激活使用？',
      a: '支付成功后，系统将进行<b>全自动即时发货</b>：<br />① 网页将实时跳转展示模板访问链接与专属兑换指引；<br />② 系统会同步发送一封包含永久访问链接与新手指南的邮件至您填写的邮箱。<br />您只需登录自己的 Notion 账号，点击右上角「Duplicate」即可完整复制到您的工作区中。'
    },
    {
      q: '不喜欢能退款吗？',
      a: '由于知行OS 属于<b>数字化虚拟商品（包含 Notion 模板底层源码架构、函数公式、自动化流水线与 Agent Skill 资产）</b>，支付成功后系统将即时自动发放源模板链接并授权复制权限，具有即时交付与不可撤回的可复制性，<b>一经发货概不支持退款</b>。建议您在购买前充分了解页面功能演示，或添加微信客服咨询确认符合需求后再行下单。'
    },
    {
      q: '不同版本有什么区别，我该选哪一个？',
      a: '<b>行动先锋版（¥279）</b>：包含知行OS 核心模板完整版、15分钟图文与视频教程、持续更新实战工作流案例，适合快速理清个人生活秩序的行动者；<br /><br /><b>超级个体版（¥319 · 90% 超级个体首选）</b>：在先锋版全部权益基础上，专享<b>官方专属答疑交流社群</b>、<b>永久多应用自动化同步支持</b>，以及<b>持续更新附赠的知行OS Agent Skill</b>，适合打造自运行数字化人生中枢的超级个体；<br /><br /><b>私享进化版（¥369）</b>：全量尊享版本，专享<b>终身大版本免费跨代升级</b>与<b>1 次免费 1v1 个人专属工作台搭建/指导</b>，适合追求极致生产力与专属定制的进阶者。'
    },
    {
      q: '使用这套模板需要开通 Notion 付费会员吗？',
      a: '<b>完全不需要！</b> 知行OS 基于 Notion 官方免费版（Free Plan）的底层规则精心设计与优化，所有数据库、自动化流与核心公式均可在免费个人账户上 100% 流畅自运行，无需为使用本系统额外支付任何 Notion 订阅费。'
    },
    {
      q: '可以开发票吗？',
      a: '可以提供正规发票。购买成功后，您可以联系售后微信客服并提供订单号、开票抬头（企业或个人）及税号等信息，我们将在 1~3 个工作日内为您开具电子增值税普通发票并发送至您的邮箱。'
    }
  ]

  // 全局 JSON 列表配置 (支持在 Notion CONFIG 中动态配置任意条数问答)
  const rawFaqList = starterConfig('STARTER_FAQ_LIST', null)
  let faqs = null
  if (rawFaqList) {
    try {
      const parsed = typeof rawFaqList === 'string' ? JSON.parse(rawFaqList) : rawFaqList
      if (Array.isArray(parsed) && parsed.length > 0) {
        faqs = parsed
          .filter(item => item && (item.q || item.question || item.title))
          .map(item => ({
            q: item.q || item.question || item.title || '',
            a: item.a || item.answer || item.desc || ''
          }))
      }
    } catch (e) {
      console.warn('[FAQ] Failed to parse STARTER_FAQ_LIST:', e)
    }
  }

  if (!faqs || faqs.length === 0) {
    faqs = dict?.faq?.items || defaultFaqs
  }

  const rawSupport = starterConfig('STARTER_FAQ_SUPPORT_TEXT', '')
  const isDefaultSupport =
    !rawSupport ||
    rawSupport === '还有其他疑问？欢迎关注公众号或添加交流群进行咨询。' ||
    rawSupport === 'Have more questions? Reach out to support anytime.'
  const supportText = isDefaultSupport
    ? t(
        'faq.support',
        isEn
          ? 'Have more questions? Reach out to support anytime.'
          : '还有其他疑问？欢迎关注公众号或添加交流群进行咨询。'
      )
    : rawSupport

  return (
    <section
      id='faq'
      className='relative overflow-hidden py-20 sm:py-28 lg:py-36 transition-colors duration-300 bg-transparent'>
      {/* 渐变氛围晕影 */}
      <div className='absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-blue-500/[0.02] dark:bg-blue-600/10 blur-[180px] pointer-events-none rounded-full' />

      <div className='container mx-auto px-4 sm:px-6 relative z-10 max-w-4xl'>
        {/* Header 标题区 */}
        <div className='mx-auto mb-12 sm:mb-20 text-center max-w-3xl'>
          {tag && (
            <div className='inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/[0.03] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] text-[#1d1d1f] dark:text-[#f5f5f7] text-[12px] sm:text-[13px] font-medium tracking-tight mb-4 backdrop-blur-md'>
              <span>{tag}</span>
            </div>
          )}
          <h2 className='mb-4 text-2xl sm:text-3xl lg:text-[40px] font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] leading-[1.2]'>
            {title}
          </h2>
          {subtitle && (
            <p className='text-[14px] sm:text-base text-[#86868b] dark:text-[#a1a1a6] max-w-2xl mx-auto leading-[1.6] text-balance'>
              {subtitle}
            </p>
          )}
          {desc && (
            <p className='text-[13px] text-[#86868b]/80 dark:text-[#a1a1a6]/80 max-w-2xl mx-auto mt-2 leading-[1.6] text-balance'>
              {desc}
            </p>
          )}
        </div>

        {/* 手风琴折叠问答列表 */}
        <div className='divide-y divide-black/[0.06] dark:divide-white/[0.08] border-y border-black/[0.06] dark:border-white/[0.08]'>
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index
            return (
              <div key={index} className='transition-colors duration-200'>
                {/* 问题点击栏 */}
                <button
                  type='button'
                  onClick={() => toggleFAQ(index)}
                  className='w-full py-4.5 sm:py-6 flex items-center justify-between gap-4 text-left group focus:outline-none cursor-pointer select-none'
                  aria-expanded={isOpen}>
                  <span className='text-[15px] sm:text-[17px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors'>
                    {faq.q}
                  </span>
                  <div
                    className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center bg-black/[0.04] dark:bg-white/[0.06] text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isOpen ? 'rotate-180 bg-blue-500/10 text-blue-600 dark:text-blue-400' : ''
                    }`}>
                    <svg
                      className='w-3.5 h-3.5'
                      fill='none'
                      stroke='currentColor'
                      viewBox='0 0 24 24'
                      strokeWidth='1.5'>
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        d='M19 9l-7 7-7-7'
                      />
                    </svg>
                  </div>
                </button>

                {/* 答案展开区 */}
                {isOpen && (
                  <div className='pb-6 pt-1 text-[15px] leading-[1.65] text-[#86868b] dark:text-[#a1a1a6]'>
                    <div
                      dangerouslySetInnerHTML={{ __html: faq.a }}
                      className='space-y-2'
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* 底部支持引导 */}
        {supportText && (
          <div className='mt-14 text-center text-[14px] font-normal text-[#86868b] dark:text-[#a1a1a6]'>
            {supportText}
          </div>
        )}
      </div>
    </section>
  )
}

export default FAQ
