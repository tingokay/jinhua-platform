# 排障手册

> 原则：**先确认你排的是哪个站点、哪份代码、哪层故障**，再改东西。
> 历史踩坑全过程见 [`../90-history/2026-11-29-incident-log.md`](../90-history/2026-11-29-incident-log.md)。

## 第 0 步：确认对象

在动手前必须回答：

1. 出问题的 URL 是什么？把它完整复制下来。
2. 这个 URL 对应哪个平台/项目？（GitHub 仓库、Cloudflare Worker、Netlify 站点、Supabase 项目是四个不同的名字）
3. 本地 `git status` / `git log -1` 是什么？线上跑的是这次提交吗？
4. 问题是“打不开”“白屏”“404”“登录失败”“上传失败”中的哪一种？错误原文是什么？

> 曾经的教训：用户打开的是 `jinhua-art.netlify.app`（另一套静态站点），团队一直在修 `jinhua-platform.netlify.app`，方向完全错了。**先对 URL。**

## 分层排查

```text
DNS / 域名
  └─ CDN / 平台路由
      └─ Worker / 运行时（构建产物、环境变量）
          └─ Next.js 页面 / Server Action
              └─ Supabase（Auth / Postgres / Storage）
```

从上往下排除，不要一上来改业务代码。

### 1. 域名 / DNS

```bash
dig +short <domain>
curl -sI https://<domain>/ | head -20
```

- 解析到 `198.18.x.x` 之类的地址，可能是本机代理接管 DNS，不代表线上故障。
- 域名打不开但 `*.workers.dev` 能开，说明是自定义域名/证书问题。

### 2. 平台与部署

- Cloudflare：Dashboard → Worker → Deployments，确认最新部署的时间与提交。
- 看构建日志有没有失败；看 `npx wrangler tail <worker>` 的运行时异常。
- 检查 Worker 名与 `wrangler.jsonc` 是否一致。
- 检查构建命令是否是 `opennextjs-cloudflare build`。

### 3. 环境变量

- 构建时变量缺失 → 产物里 `undefined` → 白屏/渲染错误。
- 运行时变量缺失 → 服务端 500。
- 两处都要有：Build variables 和 Variables & Secrets。
- 改完变量后必须重新构建（`NEXT_PUBLIC_*` 在构建时烘进产物）。

### 4. Supabase

```bash
curl -s -o /dev/null -w "health %{http_code}\n" "$NEXT_PUBLIC_SUPABASE_URL/auth/v1/health"
```

- `permission denied for table artworks` → 表级 GRANT 缺失，不只是 RLS。
- `Bucket not found`（匿名列桶）→ 先用公开对象路径验证桶是否真的存在。
- `Invalid API key` → URL/key 不匹配或有空白字符。
- 中国大陆网络直连 `*.supabase.co` 可能被重置 → 确认请求发生在服务端，而不是浏览器。

### 5. 代码与数据

- 首页：查 `artworks` 是否为空、`image_url` 是否可访问、排序字段是否存在。
- 登录：看 Supabase Auth 的日志与用户状态；邮箱验证是否开启。
- 上传：看 Server Action 的返回文案；Storage 策略、文件大小、MIME 类型；插入失败时文件是否被清理。

## 高频现象对照表

| 现象 | 最可能的原因 | 先做 |
|---|---|---|
| 白屏 / 一直转圈 | 非 OpenNext 产物；运行时崩溃 | 看 `wrangler tail`；确认构建命令 |
| 页面 404，但 curl 200 | 访问了另一个站点/域名；CDN 缓存 | 核对完整 URL；清缓存重试 |
| 首页“作品加载失败” | URL 少一位；GRANT 缺失；网络阻断 | 核对 20 位 ref；跑 health；查 GRANT |
| 登录报“服务暂时不可用” | 服务端 Supabase client 创建失败 | 查运行时变量；看 Worker 日志 |
| 登录报 `Invalid login credentials` | 密码错 / 用户未验证 / 用户不存在 | 去 Supabase Auth 看用户 |
| 上传报“登录状态已失效” | Cookie 没带上 / session 过期 | 重新登录；检查 Cookie 域 |
| 上传报“图片上传失败” | Storage 策略 / 桶 / 大小 / MIME | 看 Storage 日志与策略 |
| 上传报“作品保存失败” | 表 GRANT / RLS / 字段不匹配 | 查 SQL 错误详情 |
| 注册成功但没登录 | 开启了邮箱验证 | 去邮箱确认，或调整 Auth 设置 |
| 改了代码线上没变 | 没触发部署 / 看了旧站点 | 看 Deployments 时间与提交 |

## 禁止事项

- 不要用 `--no-verify` 绕过钩子来“先提交再说”。
- 不要在没确认 URL 的情况下大改架构。
- 不要把 `service_role` key 打进前端或日志。
- 不要为了绕过缓存而删除线上数据。
- 不要 force push `main`。

## 事故记录

故障解决后：

1. 在 `docs/40-changes/` 写变更记录（如果改了代码/配置）。
2. 更新 [`../../memory/current-state.md`](../../memory/current-state.md) 的“已知问题/最近验证”。
3. 若产生可复用经验，补到 [`../../memory/lessons.md`](../../memory/lessons.md)。
4. 若是新类型故障，把现象与处理补进本文件的对照表。
5. 重大事故可另写 `docs/90-history/YYYY-MM-DD-incident-<slug>.md`。

## 相关文档

- [本地开发](local-development.md)
- [Supabase](supabase.md)
- [Cloudflare 部署](deploy-cloudflare.md)
- [排障技能](../../.dsh/skills/incident-triage/SKILL.md)
