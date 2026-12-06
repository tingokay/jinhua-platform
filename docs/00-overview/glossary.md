# 术语表

> 目的：让新人和 AI Agent 对同一件事用同一个词。新词出现时请补在这里，而不是只在聊天里解释。

## 业务

| 术语 | 含义 |
|---|---|
| 作品（Artwork） | 艺术家上传的一件创作，当前对应 `artworks` 表一行 + Storage 一张图 |
| 投递 / 发布 | 艺术家通过 `/upload` 提交作品 |
| 策展 | 运营方挑选、组织作品形成展览；当前未实现 |
| 打赏 | 访客给艺术家的小额付费；境内属虚拟支付，见路线图 |
| MoR | Merchant of Record，代收代缴模式（Paddle / Creem 等） |
| 独立站 | 面向境外用户的 Web 站点，与小程序相对 |

## 技术

| 术语 | 含义 |
|---|---|
| App Router | Next.js 13+ 的路由/渲染模型，本项目使用 `app/` 目录 |
| RSC | React Server Component，服务端组件；首页是 RSC |
| Server Action | 以 `"use server"` 标记的服务端函数，登录/上传用它 |
| SSR | 服务端渲染；本项目首页、登录、上传均依赖服务端执行 |
| RLS | Row Level Security，Postgres 行级安全策略 |
| GRANT | 表/序列级权限；与 RLS 是两道独立的门 |
| anon key | Supabase 公开客户端密钥，权限受 RLS/GRANT 限制 |
| service_role key | Supabase 高权限密钥，**绝不能**进客户端或仓库 |
| publishable key | Supabase 新版公开密钥格式（`sb_publishable_...`），等同 anon |
| OpenNext | 把 Next.js 产物适配到非 Vercel 运行时的工具 |
| Worker | Cloudflare 的边缘运行时单元；本项目 Worker 名为 `jinhua-platform` |
| workerd | Cloudflare Workers 的运行时 |
| wrangler | Cloudflare 的 CLI |
| `.open-next/` | OpenNext 构建产物目录，已被 gitignore |
| `.dev.vars` | 本地 `wrangler dev` 的环境变量文件，已被 gitignore |

## Harness / 知识库

| 术语 | 含义 |
|---|---|
| Harness | 本项目的工程约束层：文档、记忆、技能、Git 钩子、CI 的组合 |
| 变更记录（Change record） | `docs/40-changes/YYYY-MM-DD-*.md`，一次代码/配置变更的完整说明 |
| ADR | Architecture Decision Record，`docs/20-decisions/` 下的架构决策记录 |
| Runbook | 可照做的操作手册，`docs/10-runbooks/` |
| Memory | `memory/` 下的当前状态、待决问题、经验教训 |
| Skill | `.dsh/skills/<name>/SKILL.md`，给 AI Agent 按需加载的任务说明 |
| 门禁（Gate） | pre-commit / commit-msg / pre-push / CI 的强制校验 |
| `--no-verify` | 绕过 Git 钩子的参数；除非事故处置，否则禁止使用 |
