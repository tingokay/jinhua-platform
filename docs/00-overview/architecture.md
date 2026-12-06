# 系统架构

> 状态：与 2026-12-06 的 `main` 分支代码一致（另有未提交的首页改版，见 `../../memory/current-state.md`）。
> 本文描述“现在怎么跑”，不描述“未来想怎么跑”；未来方案见 ADR 与路线图。

## 技术栈

| 层 | 选型 | 版本/说明 |
|---|---|---|
| 框架 | Next.js App Router | 15.5.29（固定版本，受 OpenNext peer 约束） |
| UI | React | 19.2.0 |
| 样式 | Tailwind CSS 4 + PostCSS | `@tailwindcss/postcss` 4.3.5 |
| 语言 | TypeScript | strict 模式 |
| 后端 | Supabase | Auth + Postgres + Storage |
| 部署 | Cloudflare Workers | `@opennextjs/cloudflare` 1.20.19 + `wrangler` 4.170.0 |
| 包管理 | npm | Node 20.18.0，npm 10.8.2；`.npmrc` 启用 `legacy-peer-deps=true` |
| 历史部署 | Netlify | `netlify.toml` 仍在仓库中，仅作历史/应急参考 |

## 目录地图

```text
app/                         Next.js App Router
  layout.tsx                 根布局与 metadata
  page.tsx                   首页（服务端读取 artworks）
  globals.css                全局样式与设计 token
  login/{page,actions}.tsx   登录/注册 UI 与 Server Action
  upload/{page,actions}.tsx  上传 UI 与 Server Action
  api/artworks/route.ts      只读 JSON 接口
src/utils/supabase/
  server.ts                  服务端 Supabase client（读写 Cookie）
  client.ts                  浏览器 Supabase client
public/                      静态资源
docs/                        知识库（本目录）
memory/                      Agent/开发者的当前状态记忆
.dsh/skills/                 DSH 项目技能（按需加载）
.harness/                    Harness 校验脚本与配置
.githooks/                   Git 钩子（pre-commit / commit-msg / pre-push）
```

## 运行时拓扑

```text
浏览器
  │  HTTPS
  ▼
Cloudflare Worker（jinhua-platform）
  │  OpenNext 适配层：把 Next.js App Router 跑在 workerd
  ├── 静态资源：.open-next/assets
  └── 服务端渲染 / Server Actions / Route Handler
          │
          ▼
     Supabase（Postgres + Auth + Storage）
       https://<project-ref>.supabase.co
```

**关键点**

- 浏览器不直接访问 Supabase（至少首页/登录/上传路径如此），避免中国大陆网络对 `*.supabase.co` 的阻断。
- `NEXT_PUBLIC_*` 变量在构建时会被写入产物；Cloudflare 的构建变量和运行时变量**两处都要配**。
- Worker 名必须与 `wrangler.jsonc` 的 `name`、`services[0].service` 一致。

## 请求流

### 1. 首页 `GET /`

`app/page.tsx` 是 async Server Component，使用 `@supabase/supabase-js` 直接查询 `artworks`，按 `created_at` 倒序渲染。

> 注意：当前工作区有一份未提交的改版 `app/page.tsx`，改成了客户端 3D 动效 + 本地 mock 图片。它尚未合并，且引用的 `/art1.jpg` 等文件不存在。以已提交版本为准。

### 2. 登录/注册 `POST /login`

`app/login/actions.ts` 的 `submitAuth`：

1. 读取 `email`、`password`、`mode`（login/register）
2. `createClient()`（服务端，带 Cookie 适配）
3. `signInWithPassword` 或 `signUp`
4. 注册未验证邮箱时返回提示；失败返回错误文案
5. 成功 `redirect("/")`

### 3. 上传 `POST /upload`

`app/upload/actions.ts` 的 `uploadArtwork`：

1. 校验标题与文件
2. `getUser()` 校验登录态
3. 上传到 Storage：`artworks/<userId>/<timestamp>-<uuid8>.<ext>`
4. `getPublicUrl()` 取公开地址
5. 插入 `artworks(title, image_url, user_id)`
6. 插入失败则删除刚上传的文件（尽力而为）
7. `revalidatePath("/")` 后 `redirect("/")`

### 4. JSON 接口 `GET /api/artworks`

服务端创建 Supabase client，查询 `artworks` 全表并返回 JSON；出错返回 500。当前没有分页、过滤或鉴权。

## 数据模型（Supabase）

**表 `public.artworks`**（以线上实际 schema 为准）：

| 列 | 类型（观察值） | 说明 |
|---|---|---|
| `id` | uuid / 主键 | 作品 ID |
| `title` | text | 标题 |
| `image_url` | text | Storage 公开 URL |
| `user_id` | uuid | 上传者，关联 `auth.users` |
| `created_at` | timestamptz | 创建时间，首页排序用 |

**Storage bucket `artworks`**：公开读；登录用户可写入自己的目录。

**权限的两道门**：RLS 策略（行级）与表级 `GRANT` 是两件事。只放开 RLS 但没 `GRANT` 会报 `permission denied for table artworks`。详细 SQL 见 [`../10-runbooks/supabase.md`](../10-runbooks/supabase.md)。

## 环境变量

| 变量 | 作用 | 哪里配 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 项目 URL（20 位 ref） | 本地 `.env.local`；Cloudflare 构建变量 + 运行时变量 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 公开 anon/publishable key | 同上 |
| `NEXTJS_ENV` | 本地 Workers 开发标识 | `.dev.vars`（仅本地） |

**已知技术债**：`src/utils/supabase/client.ts` 与 `server.ts` 里硬编码了 URL 和 anon key 作为 fallback，会让环境变量配错时“静默成功”。见 [ADR-0004](../20-decisions/0004-env-only-supabase-config.md)。

## 构建与部署

| 命令 | 作用 |
|---|---|
| `npm run dev` | Next.js 本地开发 |
| `npm run build` | 标准 Next.js 构建（Node 目标） |
| `npm run build:cf` | OpenNext 构建，产出 `.open-next/worker.js` |
| `npm run preview` | OpenNext 构建 + `wrangler dev`（本地 Workers 运行时） |
| `npm run deploy` | OpenNext 构建 + `wrangler deploy` |
| `npm run deploy:cf` | 只执行 `wrangler deploy`（不重新构建，慎用） |

详细步骤、环境变量与回滚见 [`../10-runbooks/deploy-cloudflare.md`](../10-runbooks/deploy-cloudflare.md)。

## 安全与合规边界

- anon/publishable key 是公开的，但**不能**把 `service_role` key 放进任何客户端代码或仓库。
- 上传路径按 `userId` 隔离；但 Storage 策略、文件类型/大小校验仍需在 Supabase 侧兜底。
- 没有 CSRF 之外的自定义防护；Server Action 自带 Next.js 的来源校验。
- 平台对艺术品权属有实质审查义务，当前没有审核流；上线经营前必须补。见 [`../30-product/compliance.md`](../30-product/compliance.md)。

## 相关决策

- [ADR-0001 服务端访问 Supabase](../20-decisions/0001-server-side-supabase.md)
- [ADR-0002 Cloudflare + OpenNext](../20-decisions/0002-cloudflare-opennext.md)
- [ADR-0003 Harness 工程框架](../20-decisions/0003-harness-engineering.md)
- [ADR-0004 环境变量唯一来源（提议中）](../20-decisions/0004-env-only-supabase-config.md)
