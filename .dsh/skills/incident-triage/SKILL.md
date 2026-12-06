---
name: incident-triage
description: Use when the jinhua-platform site is blank, spinning, returning 404/500, or when login or upload fails. Guides identity-first, layer-by-layer diagnosis and post-incident documentation.
---

# 故障排查（Incident Triage）

> 完整对照表见 [`docs/10-runbooks/troubleshooting.md`](../../../docs/10-runbooks/troubleshooting.md)。

## 第 0 步：确认对象（最重要）

先写下四个值，缺一不可：

```text
URL:                <完整地址>
平台/项目:          <Cloudflare Worker / Netlify site / 本地>
Git 提交:           <git log -1 --oneline>
Supabase 项目 ref:  <20 位>
```

> 历史教训：曾把 `jinhua-art.netlify.app` 当成 `jinhua-platform.netlify.app` 来修，方向完全错。

## 分层排查

```text
DNS → CDN/平台 → Worker 运行时/环境变量 → Next.js 页面/Action → Supabase
```

从上往下，一次只改一个变量。

### 1. DNS / 域名

```bash
dig +short <domain>
curl -sI https://<domain>/ | head -20
```

### 2. 平台与部署

- Cloudflare Dashboard → Deployments：最新部署时间/提交/是否失败
- `npx wrangler tail jinhua-platform`
- Worker 名与 `wrangler.jsonc` 是否一致

### 3. 环境变量

- 构建变量缺失 → 产物 `undefined` → 白屏
- 运行时变量缺失 → 服务端 500
- 改完必须重新构建

### 4. Supabase

```bash
curl -s -o /dev/null -w "%{http_code}\n" "$NEXT_PUBLIC_SUPABASE_URL/auth/v1/health"
```

- `permission denied` → GRANT
- `Bucket not found`（匿名列桶）→ 用公开对象路径验证
- `Invalid API key` → URL/key 不匹配

### 5. 代码/数据

- 首页：`artworks` 是否有数据、`image_url` 是否可访问
- 登录：Auth 用户状态、邮箱验证
- 上传：Storage 策略、文件大小/MIME、插入失败清理

## 高频对照

| 现象 | 先做 |
|---|---|
| 白屏/转圈 | 看 `wrangler tail`；确认 OpenNext 构建 |
| 404 但 curl 200 | 核对完整 URL / 另一个站点 |
| 首页加载失败 | 20 位 ref、health、GRANT |
| 登录“服务不可用” | 运行时变量、Worker 日志 |
| 上传“登录失效” | Cookie/session |
| 上传“保存失败” | GRANT/RLS/字段 |

## 禁止

- 用 `--no-verify` 绕过门禁。
- 没确认 URL 就大改架构。
- 把 `service_role` 打进前端或日志。
- force push `main`。

## 收尾

1. 代码/配置改动 → 写变更记录
2. 更新 `memory/current-state.md`
3. 新教训 → `memory/lessons.md`
4. 新故障模式 → 补 runbook 对照表
5. 重大事故 → `docs/90-history/YYYY-MM-DD-incident-<slug>.md`
