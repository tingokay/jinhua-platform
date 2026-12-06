# Cloudflare Workers 部署

> 目标平台：Cloudflare Workers + `@opennextjs/cloudflare`。
> 最后核对：2026-12-06。历史部署笔记见 [`../90-history/2026-11-30-cloudflare-deploy-notes.md`](../90-history/2026-11-30-cloudflare-deploy-notes.md)，其中部分内容已过时。

## 为什么是 OpenNext

Next.js 的 Node 产物不能直接在 workerd 上跑。`@opennextjs/cloudflare` 会把 `next build` 的结果转换成 Cloudflare Worker 可执行的 `.open-next/worker.js` + 静态资源。

因此：

- Cloudflare 的 Build command 必须是 `npx opennextjs-cloudflare build`（或 `npm run build:cf`），**不是** `npm run build`。
- 不要给页面加 `export const runtime = "edge"`，OpenNext 不支持这种混用。

## 当前配置

| 文件 | 关键内容 |
|---|---|
| `wrangler.jsonc` | `name: jinhua-platform`；入口 `.open-next/worker.js`；`nodejs_compat`；`assets` 绑定 `ASSETS`；`services[0].service` 与 name 一致 |
| `open-next.config.ts` | `defineCloudflareConfig({})`（项目无 ISR，最小配置） |
| `next.config.ts` | 仅 `experimental.serverActions.bodySizeLimit = "10mb"` |
| `package.json` | `build:cf` / `preview` / `deploy` / `deploy:cf` 脚本 |

> 若 Cloudflare 后台的 Worker 名不是 `jinhua-platform`，必须同时改 `wrangler.jsonc` 的 `name` 和 `services[0].service`。

## 部署前检查

```bash
npm run verify          # harness + lint + typecheck
npm run build:cf        # 确认 OpenNext 构建通过
```

另外确认：

- [ ] `git status` 干净，提交已推送（如果使用 Workers Builds）
- [ ] `wrangler.jsonc` 的 Worker 名与 Cloudflare 后台一致
- [ ] Supabase URL 是 20 位 ref
- [ ] 两个环境变量在 Cloudflare 的“构建时”和“运行时”两处都配了

## 环境变量（最容易漏）

`NEXT_PUBLIC_*` 会在**构建时**被写进产物；服务端代码在**运行时**也会读取。只配一处会出现“客户端正常、服务端报错”或“白屏”。

在 Cloudflare Dashboard → Workers & Pages → 你的 Worker：

1. **Settings → Build → Build variables and secrets**
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
2. **Settings → Variables & Secrets**（运行时）
   - 同样两个变量再填一遍

如果从命令行部署且变量只在 Dashboard 配，使用 `--keep-vars` 防止被覆盖：

```bash
npm run build:cf
npx wrangler deploy --keep-vars
```

> `NEXT_PUBLIC_*` 是公开值，但仍建议用 Dashboard 管理，避免换 key 时改代码。当前代码有硬编码 fallback，见 [ADR-0004](../20-decisions/0004-env-only-supabase-config.md)。

## 两种部署方式

### A. Workers Builds（推荐给日常）

Cloudflare 后台连接 GitHub 仓库，设置：

- **Build command**：`npx opennextjs-cloudflare build`
- **Deploy command**：`npx wrangler deploy`
- **Root directory**：留空（仓库根就是项目根）

推送 `main` 后自动构建部署。注意 `.npmrc` 已提交，Cloudflare 安装依赖时会带上 `legacy-peer-deps`。若仍报 `ERESOLVE`，把 Build command 改成：

```bash
npm install --legacy-peer-deps && npx opennextjs-cloudflare build
```

### B. 本机 CLI

```bash
npm run deploy          # = opennextjs-cloudflare build && wrangler deploy
```

或分步：

```bash
npm run build:cf
npx wrangler deploy --keep-vars
```

> `npm run deploy:cf` 只执行 `wrangler deploy`，不会重新构建。除非你刚刚手动构建过，否则不要用它，避免把旧产物发上去。

## 部署后验证

```bash
# 替换为实际 Worker 域名
BASE="https://jinhua-platform.<account>.workers.dev"

curl -s -o /dev/null -w "home %{http_code}\n" "$BASE/"
curl -s -o /dev/null -w "login %{http_code}\n" "$BASE/login"
curl -s -o /dev/null -w "upload %{http_code}\n" "$BASE/upload"
curl -s -o /dev/null -w "api %{http_code}\n" "$BASE/api/artworks"
```

浏览器检查：

- [ ] 首页能看到作品或空状态，不白屏
- [ ] `/login` 能注册/登录
- [ ] 登录后 `/upload` 能上传并回首页看到作品
- [ ] Console 没有 `undefined` / `Invalid API key` / CORS 错误
- [ ] Network 里没有浏览器直连 `supabase.co` 的失败请求

实时日志：

```bash
npx wrangler tail jinhua-platform
```

## 回滚

**优先用 Cloudflare 的部署版本回滚：**

```bash
npx wrangler deployments list
npx wrangler rollback <deployment-id>
```

或回到上一个 Git 提交重新部署：

```bash
git log --oneline -5
git revert <bad-commit>     # 生成一个可审计的反向提交
npm run deploy
```

不要直接 `git reset --hard` 已推送的 `main`；不要 force push，除非用户明确同意并已备份。

## 常见故障

| 现象 | 可能原因 | 处理 |
|---|---|---|
| 白屏 / 一直转圈 | 用了普通 `next build` 的产物；或运行时异常 | 确认 Build command 是 OpenNext；`wrangler tail` 看异常 |
| 首页 `undefined` / 渲染报错 | 构建时没配 `NEXT_PUBLIC_*` | 补构建变量并重新构建 |
| 服务端 500，客户端正常 | 运行时没配变量 | 补运行时变量 |
| 登录后立刻掉登录 | Cookie 写入失败 / 域名不一致 | 检查 `@supabase/ssr` 的 Cookie 适配与访问域名 |
| `Could not resolve "..."` | 依赖版本或 Node 版本不匹配 | 对齐 Node 20 / `package-lock.json`；清理重装 |
| 上传 413 | 图片超过 Server Action 限制 | 压缩到 10MB 以内；或改走直传（需评估） |
| 线上仍是旧页面 | 部署没触发 / 访问了另一个站点 | 先确认 URL 与 Worker 名，见排障手册 |

## 历史方案说明

- **Netlify**：`netlify.toml` 仍在仓库里，但 Netlify 免费额度曾耗尽，且 `jinhua-art.netlify.app` 与 `jinhua-platform.netlify.app` 是两个不同站点。不要把它当作当前目标。
- **Vercel**：曾因注册风控无法继续。
- **Node 主机（Render/Railway/阿里云等）**：如果 Cloudflare 持续不稳，可作为备选，但需要重新设计部署与缓存，见 [ADR-0002](../20-decisions/0002-cloudflare-opennext.md)。

## 相关文档

- [架构](../00-overview/architecture.md)
- [本地开发](local-development.md)
- [排障手册](troubleshooting.md)
- [部署技能](../../.dsh/skills/deploy-cloudflare/SKILL.md)
