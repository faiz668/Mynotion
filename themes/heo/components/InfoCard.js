import { ArrowRightCircle } from '@/components/HeroIcons'
import LazyImage from '@/components/LazyImage'
import { siteConfig } from '@/lib/config'
import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import { useState } from 'react'
import CONFIG from '../config'
import Announcement from './Announcement'
import Card from './Card'

export function normalizeInfoCardGreetings(value) {
  if (Array.isArray(value)) {
    return value.map(item => String(item).trim()).filter(Boolean)
  }

  if (typeof value !== 'string') {
    return []
  }

  const trimmed = value.trim()
  if (!trimmed) {
    return []
  }

  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const parsed = JSON.parse(trimmed.replace(/'/g, '"'))
      return normalizeInfoCardGreetings(parsed)
    } catch {
      return trimmed
        .slice(1, -1)
        .split(',')
        .map(item => item.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean)
    }
  }

  return [trimmed]
}

/**
 * 社交信息卡
 * @param {*} props
 * @returns
 */
export function InfoCard(props) {
  const { siteInfo, notice } = props
  const router = useRouter()
  // 在文章详情页特殊处理
  const isSlugPage = router.pathname.indexOf('/[prefix]') === 0
  const url1 = siteConfig('HEO_INFO_CARD_URL1', null, CONFIG)
  const icon1 = siteConfig('HEO_INFO_CARD_ICON1', null, CONFIG)
  const url2 = siteConfig('HEO_INFO_CARD_URL2', null, CONFIG)
  const icon2 = siteConfig('HEO_INFO_CARD_ICON2', null, CONFIG)
  return (
    <Card
      className='wow fadeInUp text-white flex flex-col w-72 overflow-hidden relative border'
      style={{
        background: 'var(--heo-infocard-bg)',
        borderColor: 'rgba(218, 181, 90, 0.22)',
        boxShadow: 'var(--heo-shadow-sm)',
        color: '#f5f0e6'
      }}>
      {/* 信息卡牌第一行 */}
      <div className='flex justify-between'>
        {/* 问候语 */}
        <GreetingsWords />
        {/* 头像 */}
        <div
          className={`${isSlugPage ? 'absolute right-0 -mt-8 -mr-6 hover:opacity-0 hover:scale-150 blur' : 'cursor-pointer'} justify-center items-center flex transform transition-all duration-200`}>
          <LazyImage
            src={siteInfo?.icon}
            className='rounded-full'
            width={isSlugPage ? 100 : 28}
            height={isSlugPage ? 100 : 28}
            alt={siteConfig('AUTHOR')}
          />
        </div>
      </div>

      <h2 className='heo-sans text-2xl font-bold mt-3' style={{ color: '#efede8' }}>{siteConfig('AUTHOR')}</h2>

      {/* 公告栏 */}
      <Announcement post={notice} style={{ color: '#d2d0ca' }} />

      <div className='flex justify-between'>
        <div className='flex space-x-2'>
          {/* 两个社交按钮 */}
          {url1 && (
            <div
              className='w-9 h-9 text-center flex items-center justify-center rounded-full border transition-opacity duration-200 hover:opacity-80'
              style={{
                background: 'var(--heo-infocard-pill)',
                borderColor: 'var(--heo-infocard-pill-border)',
                color: '#efede8'
              }}>
              <SmartLink href={url1}>
                <i className={icon1} />
              </SmartLink>
            </div>
          )}
          {url2 && (
            <div
              className='w-9 h-9 items-center flex justify-center rounded-full border transition-opacity duration-200 hover:opacity-80'
              style={{
                background: 'var(--heo-infocard-pill)',
                borderColor: 'var(--heo-infocard-pill-border)',
                color: '#efede8'
              }}>
              <SmartLink href={url2}>
                <i className={icon2} />
              </SmartLink>
            </div>
          )}
        </div>
        {/* 第三个按钮 */}
        <MoreButton />
      </div>
    </Card>
  )
}

/**
 * 了解更多按鈕
 * @returns
 */
function MoreButton() {
  const url3 = siteConfig('HEO_INFO_CARD_URL3', null, CONFIG)
  const text3 = siteConfig('HEO_INFO_CARD_TEXT3', null, CONFIG)
  if (!url3) {
    return <></>
  }
  return (
    <SmartLink href={url3}>
      <div
        style={{
          background: 'var(--heo-infocard-pill)',
          borderColor: 'var(--heo-infocard-pill-border)',
          color: '#efede8'
        }}
        className='group border hover:opacity-85 flex items-center transition-all duration-200 py-1.5 px-3 rounded-full space-x-1.5 text-sm'>
        <ArrowRightCircle className='w-4 h-4' />
        <div className='font-semibold'>{text3}</div>
      </div>
    </SmartLink>
  )
}

/**
 * 欢迎语
 */
function GreetingsWords() {
  const greetings = normalizeInfoCardGreetings(
    siteConfig('HEO_INFOCARD_GREETINGS', null, CONFIG)
  )
  const [greeting, setGreeting] = useState(greetings[0])
  if (greetings.length === 0) {
    return null
  }
  // 每次点击，随机获取greetings中的一个
  const handleChangeGreeting = () => {
    const randomIndex = Math.floor(Math.random() * greetings.length)
    setGreeting(greetings[randomIndex])
  }

  return (
    <div
      onClick={handleChangeGreeting}
      style={{
        background: 'rgba(178, 92, 52, 0.22)',
        borderColor: 'rgba(218, 181, 90, 0.32)',
        color: '#e6c674'
      }}
      className='select-none cursor-pointer py-1 px-2.5 border text-xs font-semibold rounded-full duration-200 transition-opacity hover:opacity-85'>
      {greeting}
    </div>
  )
}
