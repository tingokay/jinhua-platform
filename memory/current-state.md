# 当前状态（Current State）

> 最后核对：2026-12-06（Asia/Shanghai）
> 这是快照，不是承诺。看到过期的条目请更新，不要继续引用。

## 仓库

| 项 | 值 |
|---|---|
| 路径 | `/Users/hello/Desktop/jinhua-platform` |
| 远程 | `git@github.com:tingokay/jinhua-platform.git`（SSH） |
| 分支 | `main` |
| 基线提交 | `3795bd2`（已推送到 `origin/main`） |
| 工作区 | 有 **1 个未提交改动**：`app/page.tsx`（3D 动效 + 本地 mock 图片改版） |

> `app/page.tsx` 的未提交改版**没有**被 harness 框架提交覆盖。它引用的 `/art1.jpg`、`/art2.jpg`、`/art3.jpg`、`/art4.jpg` 目前不在 `public/`，直接运行会图片 404。是否采用这份改版，见 [`open-questions.md`](open-questions.md) 第 1 条。

## 运行时与依赖

| 项 | 值 |
|---|---|
| Node（当前本机） | 20.18.0 |
| npm | 10.8.2（`.npmrc`：`legacy-peer-deps=true`） |
| Next.js | 15.5.29 |
| React | 19.2.0 |
| Tailwind CSS | 4.3.5（`@tailwindcss/postcss`） |
| OpenNext Cloudflare | 1.20.19 |
| wrangler | 4.170.0 |

## 部署

| 项 | 状态 |
|---|---|
| 目标平台 | Cloudflare Workers |
| Worker 名 | `jinhua-platform`（与 `wrangler.jsonc` 一致） |
| 实际线上域名 | **待确认**：登录 Cloudflare Dashboard 后补充到此处 |
| 历史 Netlify 站点 | `jinhua-platform.netlify.app`（额度耗尽，非当前目标） |
| 曾混淆的站点 | `jinhua-art.netlify.app`（另一套静态站点，不是本项目） |
| 最近一次部署验证 | 待用 `wrangler tail` / 浏览器复核后更新 |

## 数据

| 项 | 值 |
|---|---|
| Supabase 项目 ref | `nawlqwhgiebrctrtdgei`（20 位） |
| API URL | `https://nawlqwhgiebrctrtdgei.supabase.co` |
| 表 | `public.artworks`（id/title/image_url/user_id/created_at） |
| Storage | bucket `artworks`（公开读） |
| Auth | 邮箱 + 密码；是否开启邮箱验证以 Dashboard 为准 |

## 环境变量

- 本地 `.env.local` 存在（含 `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`），已被 gitignore。
- 本地 `.dev.vars` 存在（`NEXTJS_ENV=development`），已被 gitignore。
- Cloudflare 需要在 **Build variables** 与 **Variables & Secrets** 两处都配置。
- 代码里仍有硬编码 fallback（技术债），见 [ADR-0004](../docs/20-decisions/0004-env-only-supabase-config.md)。

## 已建立的门禁

| 门禁 | 作用 |
|---|---|
| `pre-commit` | 代码/配置变更必须有合规变更记录；scope 覆盖；密钥/大文件检查 |
| `commit-msg` | Conventional Commits + `Change-Doc:` trailer |
| `pre-push` | harness 校验 + typecheck |
| CI | harness + lint + typecheck + build |

安装状态：**已安装**（`core.hooksPath=.githooks`，2026-12-06）。`npm install` 的 `prepare` 会自动重新安装。

## 已知问题 / 风险

1. **构建基线**：本机 Node 20.18.0 下 `npm run build` 报 `ERR_REQUIRE_ESM`（Tailwind 4.3.5 依赖 ESM-only `magic-string@1.x`）。`npm run verify`、lint、typecheck 已通过；升级 Node 22 后再验 build。
2. **Supabase fallback**：环境变量缺失时仍会“看起来能跑”，掩盖配置错误。
3. **无自动化测试**：只有 lint/typecheck/harness/build。
4. **首页方向未定**：服务端版 vs 3D 视觉版。
5. **部署平台仍可能变化**：Cloudflare 是当前目标，但历史上有兼容性/额度问题。
6. **合规能力缺失**：无实名、审核、投诉下架、订单、税务台账。
7. **npm 缓存权限**：本机 `~/.npm` 存在 root-owned 文件，`npm view/install` 可能报 EPERM；必要时用 `--cache /tmp/...` 或修复权限。

## 下一步（建议顺序）

1. 决定首页方向并清理未提交改动。
2. 解决构建基线（Node 升级或 Tailwind 版本调整），让 `npm run build` 稳定通过。
3. 实施 ADR-0004，移除 fallback。
4. 确认 Cloudflare 域名与两处变量，补全部署验证。
5. 补最小测试与作品详情页。
