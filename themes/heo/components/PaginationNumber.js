import { ChevronDoubleRight } from '@/components/HeroIcons'
import { useGlobal } from '@/lib/global'
import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import { useState } from 'react'

/**
 * 数字翻页插件
 * @param page 当前页码
 * @param showNext 是否有下一页
 * @returns {JSX.Element}
 * @constructor
 */
const PaginationNumber = ({ page, totalPage }) => {
  const router = useRouter()
  const { locale } = useGlobal()
  const currentPage = +page
  const showNext = page < totalPage
  const showPrev = currentPage !== 1
  const pagePrefix = router.asPath
    .split('?')[0]
    .replace(/\/page\/[1-9]\d*/, '')
    .replace(/\/$/, '')
    .replace('.html', '')
  const topic = router.query?.topic ? String(router.query.topic) : null
  const category = router.query?.category ? String(router.query.category) : null

  const buildPageHref = targetPage => {
    const p = Number(targetPage)
    if (topic) {
      const base = category
        ? `/category/${encodeURIComponent(category)}`
        : pagePrefix
      return `${base}?topic=${encodeURIComponent(topic)}${p > 1 ? `&page=${p}` : ''}`
    }
    const pathname = p === 1 ? `${pagePrefix}/` : `${pagePrefix}/page/${p}`
    return router.query?.s ? { pathname, query: { s: router.query.s } } : pathname
  }

  const pages = generatePages(buildPageHref, page, currentPage, totalPage)

  const [value, setValue] = useState('')

  const handleInputChange = event => {
    const newValue = event.target.value.replace(/[^0-9]/g, '')
    setValue(newValue)
  }

  /**
   * 调到指定页
   */
  const jumpToPage = () => {
    const target = parseInt(value, 10)
    if (target >= 1) {
      router.push(buildPageHref(target))
    }
  }

  return (
    <>
      {/* pc端分页按钮 */}
      <div className='hidden lg:flex justify-between items-end mt-10 font-medium text-black duration-500 dark:text-gray-300 pt-3 space-x-2 overflow-x-auto'>
        {/* 上一页 */}
        <SmartLink
          href={buildPageHref(Math.max(1, currentPage - 1))}
          rel='prev'
          className={`${currentPage === 1 ? 'invisible' : 'block'}`}>
          <div
            style={{ background: 'var(--heo-surface-solid)', borderColor: 'var(--heo-border)', color: 'var(--heo-ink)' }}
            className='relative w-24 h-10 flex items-center transition-all duration-200 justify-center py-2 px-2 border rounded-lg cursor-pointer group hover:opacity-85'>
            <i className='fas fa-angle-left mr-2 transition-all duration-200 transform group-hover:-translate-x-4' />
            <div className='absolute translate-x-4 ml-2 opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0'>
              {locale.PAGINATION.PREV}
            </div>
          </div>
        </SmartLink>

        {/* 分页 */}
        <div className='flex items-center space-x-2'>
          {pages}

          {/* 跳转页码 */}
          <div
            style={{ background: 'var(--heo-surface-solid)', borderColor: 'var(--heo-border)', color: 'var(--heo-ink)' }}
            className='h-10 border flex justify-center items-center rounded-lg group transition-all duration-200'>
            <input
              value={value}
              style={{ background: 'var(--heo-surface-soft)', color: 'var(--heo-ink)' }}
              className='w-0 group-hover:w-20 group-hover:px-3 transition-all duration-200 border-none outline-none h-full rounded-lg'
              onInput={handleInputChange}></input>
            <div
              onClick={jumpToPage}
              style={{ color: 'var(--heo-ink-secondary)' }}
              className='cursor-pointer px-4 py-2 group-hover:px-2 group-hover:mx-1 group-hover:rounded hover:opacity-80'>
              <ChevronDoubleRight className={'w-4 h-4'} />
            </div>
          </div>
        </div>

        {/* 下一页 */}
        <SmartLink
          href={buildPageHref(currentPage + 1)}
          rel='next'
          className={`${+showNext ? 'block' : 'invisible'} `}>
          <div
            style={{ background: 'var(--heo-surface-solid)', borderColor: 'var(--heo-border)', color: 'var(--heo-ink)' }}
            className='relative w-24 h-10 flex items-center transition-all duration-200 justify-center py-2 px-2 border rounded-lg cursor-pointer group hover:opacity-85'>
            <i className='fas fa-angle-right mr-2 transition-all duration-200 transform group-hover:translate-x-6' />
            <div className='absolute -translate-x-10 ml-2 opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:-translate-x-2'>
              {locale.PAGINATION.NEXT}
            </div>
          </div>
        </SmartLink>
      </div>

      {/* 移动端分页 */}

      <div className='lg:hidden w-full flex flex-row'>
        {/* 上一页 */}
        <SmartLink
          href={buildPageHref(Math.max(1, currentPage - 1))}
          rel='prev'
          style={{
            background: 'var(--heo-surface-solid)',
            borderColor: 'var(--heo-border)',
            color: 'var(--heo-ink)'
          }}
          className={`${showPrev ? 'block' : 'hidden'} relative w-full flex-1 h-14 flex items-center transition-all duration-200 justify-center py-2 px-2 border rounded-xl cursor-pointer`}>
          {locale.PAGINATION.PREV}
        </SmartLink>

        {showPrev && showNext && <div className='w-12'></div>}

        {/* 下一页 */}
        <SmartLink
          href={buildPageHref(currentPage + 1)}
          rel='next'
          style={{
            background: 'var(--heo-surface-solid)',
            borderColor: 'var(--heo-border)',
            color: 'var(--heo-ink)'
          }}
          className={`${+showNext ? 'block' : 'hidden'} relative w-full flex-1 h-14 flex items-center transition-all duration-200 justify-center py-2 px-2 border rounded-xl cursor-pointer`}>
          {locale.PAGINATION.NEXT}
        </SmartLink>
      </div>
    </>
  )
}

/**
 * 页码按钮
 * @param {*} page
 * @param {*} currentPage
 * @param {*} pagePrefix
 * @returns
 */
function getPageElement(page, currentPage, buildPageHref) {
  const selected = page + '' === currentPage + ''
  if (!page) {
    return <></>
  }
  return (
    <SmartLink
      href={buildPageHref(page)}
      key={page}
      passHref
      style={
        selected
          ? {
              background: 'var(--heo-accent)',
              borderColor: 'var(--heo-accent)',
              color: 'var(--heo-btn-on-accent)'
            }
          : {
              background: 'var(--heo-surface-solid)',
              borderColor: 'var(--heo-border)',
              color: 'var(--heo-ink-secondary)'
            }
      }
      className='px-4 border py-2 rounded-lg drop-shadow-sm duration-200 transition-colors hover:opacity-85'>
      {page}
    </SmartLink>
  )
}

/**
 * 获取所有页码
 * @param {*} pagePrefix
 * @param {*} page
 * @param {*} currentPage
 * @param {*} totalPage
 * @returns
 */
function generatePages(buildPageHref, page, currentPage, totalPage) {
  const pages = []
  const groupCount = 7 // 最多显示页签数
  if (totalPage <= groupCount) {
    for (let i = 1; i <= totalPage; i++) {
      pages.push(getPageElement(i, page, buildPageHref))
    }
  } else {
    pages.push(getPageElement(1, page, buildPageHref))
    const dynamicGroupCount = groupCount - 2
    let startPage = currentPage - 2
    if (startPage <= 1) {
      startPage = 2
    }
    if (startPage + dynamicGroupCount > totalPage) {
      startPage = totalPage - dynamicGroupCount
    }
    if (startPage > 2) {
      pages.push(
        <div key={-1} className='-mt-2 mx-1'>
          ...{' '}
        </div>
      )
    }

    for (let i = 0; i < dynamicGroupCount; i++) {
      if (startPage + i < totalPage) {
        pages.push(getPageElement(startPage + i, page, buildPageHref))
      }
    }

    if (startPage + dynamicGroupCount < totalPage) {
      pages.push(<div key={-2}>... </div>)
    }

    pages.push(getPageElement(totalPage, page, buildPageHref))
  }
  return pages
}
export default PaginationNumber
