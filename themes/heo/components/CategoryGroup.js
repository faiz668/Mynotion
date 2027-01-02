import SmartLink from '@/components/SmartLink'

const CategoryGroup = ({ currentCategory, categories }) => {
  if (!categories) {
    return <></>
  }
  return <>
    <div id='category-list' className='flex flex-wrap mx-4'>
      {categories.map(category => {
        const selected = currentCategory === category.name
        return (
          <SmartLink
            key={category.name}
            href={`/category/${category.name}`}
            passHref
            style={
              selected
                ? {
                    background: 'var(--heo-accent)',
                    color: 'var(--heo-btn-on-accent)'
                  }
                : {
                    color: 'var(--heo-ink-secondary)'
                  }
            }
            className='heo-hover-accent-bg rounded-lg text-sm w-full items-center duration-300 px-2 cursor-pointer py-1 font-light'>

            <div> <i className={`mr-2 fas ${selected ? 'fa-folder-open' : 'fa-folder'}`} />{category.name}({category.count})</div>

          </SmartLink>
        )
      })}
    </div>
  </>
}

export default CategoryGroup
