# 金花 · 独立艺术平台

面向独立艺术家的作品展示与投递平台。艺术家注册后上传作品，访客在首页浏览。

> 当前是**可运行的最小闭环**：首页浏览 + 邮箱登录/注册 + 登录后上传单图。
> 没有支付、订单、审核后台、小程序、App。产品与合规规划见 [路线图](docs/30-product/roadmap.md)。

## 技术栈

- Next.js 15.5（App Router）+ React 19 + TypeScript（strict）
- Tailwind CSS 4
- Supabase（Auth + Postgres + Storage）
- Cloudflare Workers + OpenNext（部署）
- Node >= 20.19（推荐 22 LTS，见 `.nvmrc`）

## 快速开始

```bash
npm install                 # 自动安装 Git 钩子
cp .env.example .env.local  # 填 Supabase URL / anon key
npm run dev                 # http://localhost:3000
```

需要一个 Supabase 项目，且已建好 `artworks` 表与 Storage 桶。
配置步骤：[`docs/10-runbooks/supabase.md`](docs/10-runbooks/supabase.md)。

## 常用命令

| 命令 | 说明 |
|---|---|
| `npm run dev` | 本地开发 |
| `npm run build` | 标准构建 |
| `npm run build:cf` | OpenNext 构建（Cloudflare） |
| `npm run preview` | 本地 Workers 运行时 |
| `npm run deploy` | 构建并部署到 Cloudflare |
| `npm run verify` | harness + lint + typecheck |
| `npm run harness:verify` | 知识库/变更记录/链接/密钥校验 |
| `npm run harness:doctor` | 检查钩子与环境 |

## 仓库结构

```text
app/                   页面、Server Actions、API
src/utils/supabase/    Supabase 客户端
docs/                  知识库（先看 docs/README.md）
memory/                当前状态、待决问题、经验教训
.dsh/skills/           DSH 项目技能
.harness/              校验脚本与配置
.githooks/             Git 钩子（pre-commit / commit-msg / pre-push）
```

## 强制工作流

任何代码/配置改动都必须：

1. 在 `docs/40-changes/` 新增 `YYYY-MM-DD-*.md`
2. 填 frontmatter（title/date/status/author/scope）和五个章节
3. 通过 `npm run verify`
4. 用 Conventional Commits 提交，并带 `Change-Doc:` trailer

详见 [`AGENTS.md`](AGENTS.md) 与 [`docs/40-changes/TEMPLATE.md`](docs/40-changes/TEMPLATE.md)。
钩子未安装时运行 `npm run harness:install`。

## 文档入口

- [知识库索引](docs/README.md)
- [架构](docs/00-overview/architecture.md)
- [本地开发](docs/10-runbooks/local-development.md)
- [Cloudflare 部署](docs/10-runbooks/deploy-cloudflare.md)
- [排障手册](docs/10-runbooks/troubleshooting.md)
- [架构决策](docs/20-decisions/README.md)
- [当前状态](memory/current-state.md)
- [待决问题](memory/open-questions.md)

## 已知问题

- 本机 Node 20.18 下构建可能因 Tailwind 4.3.5 + ESM-only `magic-string` 报 `ERR_REQUIRE_ESM`；升级到 Node 22 或见 [待决问题](memory/open-questions.md#2-构建基线怎么修)。
- `app/page.tsx` 有一份未提交的 3D 改版，引用的图片资源缺失；是否采用待定。
- Supabase URL/key 仍有硬编码 fallback，计划移除（[ADR-0004](docs/20-decisions/0004-env-only-supabase-config.md)）。
- 没有自动化测试。

## License

未声明。使用/分发前请先与仓库所有者确认。
