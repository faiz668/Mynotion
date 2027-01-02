import { fireEvent, render, screen } from '@testing-library/react'
import { RESOURCE_CATEGORIES, RESOURCE_SCENES } from '@/lib/notion-resources'
import ResourceFilterBar from '@/themes/heo/components/ResourceFilterBar'

const sampleItems = [
  {
    id: '1',
    name: 'LMArena',
    slug: 'lmarena',
    category: '评测与榜单',
    scenes: ['模型测评']
  },
  {
    id: '2',
    name: 'OpenCode',
    slug: 'opencode',
    category: '开源项目',
    scenes: ['编程开发', '模型测评']
  },
  {
    id: '3',
    name: 'Obsidian',
    slug: 'obsidian',
    category: '生产力利器',
    scenes: ['知识管理']
  },
  {
    id: '4',
    name: 'HuggingFace',
    slug: 'huggingface',
    category: '聚合站点',
    scenes: ['模型与社区']
  }
]

describe('heo ResourceFilterBar', () => {
  it('hides 0-item categories like 技能与提示词 and renders non-empty categories and scenes', () => {
    render(
      <ResourceFilterBar
        items={sampleItems}
        categories={RESOURCE_CATEGORIES}
        scenes={RESOURCE_SCENES}
        activeKind=''
        activeScene=''
        matchedCount={sampleItems.length}
        onSelectKind={jest.fn()}
        onSelectScene={jest.fn()}
        onReset={jest.fn()}
      />
    )

    expect(screen.getByRole('button', { name: /全部\s*4/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    expect(screen.getByRole('button', { name: /评测与榜单\s*1/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /开源项目\s*1/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /生产力利器\s*1/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /聚合站点\s*1/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /技能与提示词/ })).not.toBeInTheDocument()

    expect(screen.getByRole('button', { name: '全部场景' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    expect(screen.getByRole('button', { name: /模型测评\s*2/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /编程开发\s*1/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /知识管理\s*1/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /模型与社区\s*1/ })).toBeInTheDocument()

    expect(screen.queryByRole('button', { name: '重置' })).not.toBeInTheDocument()
  })

  it('fires independent click callbacks for 栏目 and 场景 regardless of whether 栏目 is selected', () => {
    const onSelectKind = jest.fn()
    const onSelectScene = jest.fn()

    render(
      <ResourceFilterBar
        items={sampleItems}
        categories={RESOURCE_CATEGORIES}
        scenes={RESOURCE_SCENES}
        activeKind=''
        activeScene=''
        matchedCount={sampleItems.length}
        onSelectKind={onSelectKind}
        onSelectScene={onSelectScene}
        onReset={jest.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /模型测评/ }))
    expect(onSelectScene).toHaveBeenCalledWith('模型测评')
    expect(onSelectKind).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: /开源项目/ }))
    expect(onSelectKind).toHaveBeenCalledWith('开源项目')
  })

  it('sets aria-pressed on active pills and toggles off when clicking an active pill', () => {
    const onSelectKind = jest.fn()
    const onSelectScene = jest.fn()

    render(
      <ResourceFilterBar
        items={sampleItems}
        categories={RESOURCE_CATEGORIES}
        scenes={RESOURCE_SCENES}
        activeKind='开源项目'
        activeScene='模型测评'
        matchedCount={1}
        onSelectKind={onSelectKind}
        onSelectScene={onSelectScene}
        onReset={jest.fn()}
      />
    )

    const kindBtn = screen.getByRole('button', { name: /开源项目/ })
    const sceneBtn = screen.getByRole('button', { name: /模型测评/ })
    const allKindBtn = screen.getByRole('button', { name: /全部\s*4/ })
    const allSceneBtn = screen.getByRole('button', { name: '全部场景' })

    expect(kindBtn).toHaveAttribute('aria-pressed', 'true')
    expect(sceneBtn).toHaveAttribute('aria-pressed', 'true')
    expect(allKindBtn).toHaveAttribute('aria-pressed', 'false')
    expect(allSceneBtn).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(kindBtn)
    expect(onSelectKind).toHaveBeenCalledWith('')

    fireEvent.click(sceneBtn)
    expect(onSelectScene).toHaveBeenCalledWith('')
  })

  it('shows matched count and reset button only when filtered and triggers onReset', () => {
    const onReset = jest.fn()

    const { rerender } = render(
      <ResourceFilterBar
        items={sampleItems}
        categories={RESOURCE_CATEGORIES}
        scenes={RESOURCE_SCENES}
        activeKind=''
        activeScene=''
        matchedCount={4}
        onSelectKind={jest.fn()}
        onSelectScene={jest.fn()}
        onReset={onReset}
      />
    )

    expect(screen.queryByRole('button', { name: '重置' })).not.toBeInTheDocument()
    expect(screen.getByText('显示 4 / 4')).toBeInTheDocument()

    rerender(
      <ResourceFilterBar
        items={sampleItems}
        categories={RESOURCE_CATEGORIES}
        scenes={RESOURCE_SCENES}
        activeKind=''
        activeScene='模型测评'
        matchedCount={2}
        onSelectKind={jest.fn()}
        onSelectScene={jest.fn()}
        onReset={onReset}
      />
    )

    expect(screen.getByText('显示 2 / 4')).toBeInTheDocument()
    const resetBtn = screen.getByRole('button', { name: '重置' })
    expect(resetBtn).toBeInTheDocument()

    fireEvent.click(resetBtn)
    expect(onReset).toHaveBeenCalledTimes(1)
  })
})
