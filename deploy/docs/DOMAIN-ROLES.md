# one2agi 域名独立拓扑与运行边界 (双站架构)

> **架构解耦声明 (ADR-009)**：原 `clipper.one2agi.com`（3032 端口，Notion 剪藏官网与收银台）已彻底完成物理级解耦，迁入独立 Next.js 全栈工程（`notion-clipper-web`），其独立容器与 Redis 键空间（`clipper:*`）由专属的 `clipper-ops` Skill 统一运维。NotionNext 当前仅承载 `www` 品牌站 与 `way` 内容站双容器。

## 当前职责

| 能力                               | `www.one2agi.com` | `way.one2agi.com`  |
| ---------------------------------- | ----------------- | ------------------ |
| 主题                               | starter           | heo                |
| 容器 & 端口                        | `notionnext-app` (3030) | `notionnext-way` (3031) |
| 首页                               | 知行OS 品牌落地页  | 内容/博客首页      |
| 文章、Page、归档、分类、标签、搜索 | 308 到 way        | **独占正式页面 (SEO)** |
| 评论、知识图谱、RSS                | 不对用户提供      | 正式入口           |
| Sitemap                            | 仅品牌首页        | **完整内容 (SEO)** |
| GEO (llms.txt / pricing.md)        | 仅品牌概览        | 全量博客文章与知识库索引 |
| Schema.org 结构化数据              | WebSite           | WebSite + BlogPosting |
| Webhook HTTP 入口                  | 接收并入共享队列  | 可用但不是订阅地址 |
| Webhook 队列消费                   | 否                | 是，每分钟一次     |
| 商业化 & 裂变                      | 旗舰全家桶入口    | 旗舰全家桶入口     |

## 缓存边界

共享 Redis (6379) 中的 Notion 原始数据、文章 blocks、7 天兜底、Webhook 队列、
路由状态和知识图谱来源。两个容器不得共享 `.next`、build ID、JS/CSS 或
ISR 渲染结果；`notion-cache` 与 `notion-cache-way` 保持独立。

## 部署

### 标准部署
共享代码变化使用：

```bash
cd /home/morav/myblog/NotionNext
./deploy/scripts/deploy.sh tencent-vps
```

脚本构建、传输并启动同一 tag 的 `notionnext` 与 `notionnext-way`，同步
Compose/nginx 配置，再检查 3030、3031、知识图谱和各站路由。

## 人工验收

```bash
curl -I https://www.one2agi.com/
curl -I https://way.one2agi.com/
curl -I 'https://www.one2agi.com/article/3213?from=legacy'
```

预期：知行OS 首页 200；way 内容站 200；www 文章 308 且 `Location` 保留路径和查询参数。

## 回滚

将两个服务同时切回上一个 tag，并恢复上一个 nginx 配置。不要执行
`docker compose down -v`，共享 Redis 数据和两套独立 Next 缓存无需迁移。
