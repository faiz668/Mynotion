import SmartLink from '@/components/SmartLink'
import { HashTag } from '@/components/HeroIcons'
import { useMemo } from 'react'

/**
 * 二级专题胶囊栏组件
 * 位于 CategoryBar (一级主题) 下方，展示当前分类下的二级专题或全局核心专题
 * @param {*} props
 * @returns
 */
export default function TagFilterBar(props) {
  const { posts, allNavPages, tagOptions, tag: currentTag, category: currentCategory } = props

  // 计算当前分类下包含的所有二级专题 (Tags)
  const categoryTags = useMemo(() => {
    if (!currentCategory) {
      // 首页/未选中分类时，展示前 10 个热门/核心专题
      return tagOptions?.slice(0, 10) || []
    }

    // 筛选属于当前分类的所有文章
    const sourcePosts = allNavPages || posts || []
    const matchingPosts = sourcePosts.filter(
      p => p?.category && String(p.category).trim() === String(currentCategory).trim()
    )

    // 统计当前分类下的 tag 频次
    const tagCountMap = {}
    matchingPosts.forEach(p => {
      if (Array.isArray(p?.tags)) {
        p.tags.forEach(t => {
          if (t) {
            tagCountMap[t] = (tagCountMap[t] || 0) + 1
          }
        })
      } else if (Array.isArray(p?.tagItems)) {
        p.tagItems.forEach(t => {
          if (t?.name) {
            tagCountMap[t.name] = (tagCountMap[t.name] || 0) + 1
          }
        })
      }
    })

    const tags = Object.keys(tagCountMap).map(name => ({
      name,
      count: tagCountMap[name]
    }))

    // 按数量倒序排列
    return tags.sort((a, b) => b.count - a.count)
  }, [currentCategory, allNavPages, posts, tagOptions])

  // 如果没有标签，则不占用视觉空间
  if (!categoryTags || categoryTags.length === 0) {
    return null
  }

  return (
    <div
      id='tag-filter-bar'
      className='wow fadeInUp w-full mb-4 px-2 py-2 flex items-center justify-between overflow-hidden rounded-xl bg-gray-50/80 dark:bg-[#181818] border border-gray-200/60 dark:border-gray-800/80 backdrop-blur-sm transition-all duration-200'>
      <div className='flex items-center space-x-2 overflow-x-auto scroll-smooth scroll-hidden pr-2 w-full'>
        {/* 前缀标识 */}
        <div className='flex items-center text-xs font-bold text-gray-500 dark:text-gray-400 whitespace-nowrap pl-1 pr-1'>
          <span className='mr-1'>🏷️</span> 专题:
        </div>

        {/* 全部专题按钮 */}
        {currentCategory && (
          <SmartLink
            href={`/category/${encodeURIComponent(currentCategory)}`}
            className={`text-xs px-2.5 py-1 rounded-lg whitespace-nowrap transition-all duration-200 ${
              !currentTag
                ? 'bg-indigo-600 dark:bg-yellow-600 text-white font-bold shadow-sm'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-gray-700'
            }`}>
            全部
          </SmartLink>
        )}

        {/* 二级专题胶囊标签列表 */}
        {categoryTags.map(tag => {
          const isSelected = currentTag === tag.name
          return (
            <SmartLink
              key={tag.name}
              href={`/tag/${encodeURIComponent(tag.name)}`}
              className={`text-xs px-2.5 py-1 rounded-lg flex items-center whitespace-nowrap transition-all duration-200 ${
                isSelected
                  ? 'bg-indigo-600 dark:bg-yellow-600 text-white font-bold shadow-sm'
                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-yellow-500 hover:bg-indigo-50 dark:hover:bg-gray-700 border border-gray-100 dark:border-gray-700/50'
              }`}>
              <HashTag className='w-3 h-3 mr-0.5 opacity-60' />
              <span>{tag.name}</span>
              {typeof tag.count === 'number' && (
                <span className='ml-1 opacity-75 text-[10px]'>({tag.count})</span>
              )}
            </SmartLink>
          )
        })}
      </div>
    </div>
  )
}
