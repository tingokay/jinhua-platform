# 经验教训（Lessons）

> 从事故与返工中提炼的可复用结论。每条尽量附“当时发生了什么”，避免变成口号。

## 1. 先确认站点身份，再改代码

**当时**：用户打开 `jinhua-art.netlify.app`，团队一直在修 `jinhua-platform.netlify.app`；两边都“看起来像”项目，导致大量无效排查。

**做法**：排障第一步记录完整 URL、平台项目名、Git 提交、Worker/站点名；四者不一致就先停下来核对。

## 2. Supabase project ref 是 20 位

**当时**：URL 少一位（`nawlqwhgiebrctrdgei` vs `nawlqwhgiebrctrtdgei`），域名根本不存在，但错误表现为网络/权限问题。

**做法**：复制 URL 后数一下 ref 长度；用 `/auth/v1/health` 验证域名是否可达。

## 3. RLS 策略 ≠ 表级 GRANT

**当时**：策略写了 `using(true)`，仍报 `permission denied for table artworks`。

**做法**：权限问题同时检查 `GRANT` 与 RLS；两者是两道门。SQL 见 `docs/10-runbooks/supabase.md`。

## 4. 匿名 key 看不到桶元数据，不代表桶不存在

**当时**：用匿名 key 列桶返回 `[]` / `Bucket not found`，于是反复建桶；实际上桶一直存在。

**做法**：用公开对象路径验证：返回 `NoSuchKey` 说明桶存在；返回 `Bucket not found` 才是真不存在。

## 5. 部署平台不同，结论不能直接搬

**当时**：Netlify 的 404 被误判为 CDN 缓存；换到 Cloudflare 后又遇到 SSR 适配问题。

**做法**：先确认平台（Netlify/Cloudflare/Node），再套对应 runbook；不要把 A 平台的经验直接用在 B 平台。

## 6. 浏览器直连 Supabase 在国内不可靠

**当时**：本地/手机一直 `Failed to fetch`，改 key、改 DNS、改 hosts 都无效。

**做法**：数据访问放服务端；浏览器只请求自己的域名。见 ADR-0001。

## 7. 依赖版本以 `package.json` + lockfile 为准

**当时**：`.npmrc` 存在，但 `node_modules` 是旧版本残留（next 15.0.3 vs 15.5.29），报 `Can't resolve 'tailwindcss'`。

**做法**：怀疑依赖问题时先 `npm ls <pkg>`；必要时删除 `node_modules`/`.next`/`.open-next` 重装。

## 8. Server Action 上传体积默认 1MB

**当时**：上传图片直接抛异常。需要 `experimental.serverActions.bodySizeLimit = "10mb"`。

**做法**：改上传逻辑时同步检查 `next.config.ts`；超过 10MB 的图片应在客户端压缩或改直传。

## 9. 不要把“本地能跑”当成“线上能跑”

**当时**：`next dev` 正常，Cloudflare 上白屏；Node 与 workerd 的运行时差异、构建变量差异都会导致。

**做法**：服务端改动至少跑一次 `npm run preview`；部署后按 runbook 验证四条路径。

## 10. 文档必须和代码在同一个提交里

**当时**：根目录 5 个 md 互相覆盖，过时结论被反复引用；聊天里的关键教训没有沉淀。

**做法**：用 Harness 门禁强制变更记录；历史文档标注“历史快照”；当前事实只写在 `memory/current-state.md`。

## 11. 构建失败可能来自 Node 版本，不是业务代码

**当时**：`npm run build` 报 `ERR_REQUIRE_ESM`（`magic-string@1.x` 是 ESM-only，Tailwind 的 CJS 入口用 `require` 加载）。Node 20.18 不支持 `require(esm)`。

**做法**：先看错误是否发生在依赖/工具链；记录 Node 版本；升级 Node 或调整依赖版本，并在 CI 固定版本。

## 12. 不要用 `--no-verify` 解决门禁问题

门禁失败通常说明变更记录缺失或校验不过。绕过会让问题进入历史，下一次更难查。事故处置需要绕过时，必须在变更记录/事故记录里写明原因。
