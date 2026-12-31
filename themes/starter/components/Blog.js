/* eslint-disable @next/next/no-img-element */
import { siteConfig } from '@/lib/config'
import CONFIG, { starterConfig } from '../config'
import SmartLink from '@/components/SmartLink'

/**
 * 知识库与深度实践 (Blog) - Linear 极简暗黑文章卡片
 * 消除旧版本 #111928 与深蓝背景断层，完美融入全站深空黑设计系统
 */
export const Blog = ({ posts, ...props }) => {
  const config = props?.NOTION_CONFIG || CONFIG
  const starterConfigHelper = (key, defaultVal) => {
    return siteConfig(key, defaultVal, config)
  }

  if (!starterConfigHelper('STARTER_BLOG_ENABLE', false)) {
    return null
  }

  const title = starterConfigHelper('STARTER_BLOG_TITLE', '深度实践与认知升级')
  const text1 = starterConfigHelper(
    'STARTER_BLOG_TEXT_1',
    '知行合一 · 知识库与实践手记'
  )
  const text2 = starterConfigHelper(
    'STARTER_BLOG_TEXT_2',
    '探索 AI 时代的个人操作系统、知识资产沉淀与超级个体自运行法则。'
  )

  return (
    <section className='relative overflow-hidden bg-white dark:bg-[#07090E] py-20 lg:py-28 transition-colors duration-300'>
      {/* 渐变微光 */}
      <div className='absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-blue-500/5 blur-[160px] pointer-events-none rounded-full' />

      <div className='container mx-auto px-4 relative z-10 max-w-6xl'>
        {/* Header 标题区 */}
        <div className='mx-auto mb-16 text-center max-w-3xl'>
          <div className='inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-wider mb-4'>
            <span>📚 {title}</span>
          </div>
          <h2 className='mb-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl'>
            {text1}
          </h2>
          <p
            dangerouslySetInnerHTML={{ __html: text2 }}
            className='text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto'
          />
        </div>

        {/* 博客文章卡片网格 */}
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'>
          {posts?.map((item, index) => {
            return (
              <div
                key={index}
                className='group rounded-3xl overflow-hidden bg-slate-50/50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/5 shadow-xs hover:border-blue-500/40 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between'>
                <div>
                  {/* 封面图 */}
                  {item.pageCoverThumbnail && (
                    <div className='relative overflow-hidden aspect-[16/9] bg-slate-100 dark:bg-slate-800'>
                      <SmartLink href={item?.href} className='block w-full h-full'>
                        <img
                          src={item.pageCoverThumbnail}
                          alt={item.title}
                          className='w-full h-full object-cover group-hover:scale-105 transition-transform duration-500'
                        />
                      </SmartLink>
                    </div>
                  )}

                  {/* 文章信息 */}
                  <div className='p-6 sm:p-7 space-y-3'>
                    <div className='flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400'>
                      <span className='px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-semibold'>
                        深度长文
                      </span>
                      <span>{item.publishDay}</span>
                    </div>

                    <h3 className='text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2 leading-snug'>
                      <SmartLink href={item?.href} className='hover:underline'>
                        {item.title}
                      </SmartLink>
                    </h3>

                    <p className='text-sm text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed'>
                      {item.summary || '点击阅读全文，查看知行OS系统的实战工作流与落地方法论...'}
                    </p>
                  </div>
                </div>

                {/* 底部阅读更多 */}
                <div className='px-6 pb-6 pt-2 sm:px-7'>
                  <SmartLink
                    href={item?.href}
                    className='inline-flex items-center gap-2 text-sm font-semibold text-blue-600 dark:text-blue-400 group-hover:translate-x-1 transition-transform'>
                    <span>阅读全文</span>
                    <span>→</span>
                  </SmartLink>
                </div>
              </div>
            )
          })}
        </div>

        {/* 底部查看全部文章 */}
        <div className='mt-14 text-center'>
          <SmartLink
            href='/archive'
            className='inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 font-semibold text-sm transition-all border border-slate-200/60 dark:border-white/5'>
            <span>探索全部深度实践文章</span>
            <span>→</span>
          </SmartLink>
        </div>
      </div>
    </section>
  )
}

export default Blog
