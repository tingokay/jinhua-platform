---
name: deploy-cloudflare
description: Use when deploying jinhua-platform to Cloudflare Workers, changing wrangler or OpenNext configuration, or diagnosing a deployed build that is blank, erroring, or serving stale content.
---

# Cloudflare 部署

> 完整步骤见 [`docs/10-runbooks/deploy-cloudflare.md`](../../../docs/10-runbooks/deploy-cloudflare.md)。本技能只给操作顺序与判断点。

## 先确认

1. 目标 Worker 名是不是 `jinhua-platform`？后台、`wrangler.jsonc` 的 `name`、`services[0].service` 三处必须一致。
2. 你访问的域名是不是这个 Worker？（历史上曾把 `jinhua-art` 和 `jinhua-platform` 搞混）
3. 本次改动是否已经提交并推送？Workers Builds 只认仓库。

## 本地预检

```bash
npm run verify
npm run build:cf
```

`build:cf` 必须成功产出 `.open-next/worker.js`。不要用普通 `npm run build` 的产物去部署 Workers。

## 环境变量

Cloudflare Dashboard → Worker：

- **Settings → Build → Build variables and secrets**：`NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Settings → Variables & Secrets**：同样两个变量

`NEXT_PUBLIC_*` 在构建时烘进产物，漏了构建变量会白屏；漏了运行时变量会服务端 500。

## 部署

**Workers Builds（推荐）**

- Build command：`npx opennextjs-cloudflare build`
- Deploy command：`npx wrangler deploy`
- Root directory：留空

**本机 CLI**

```bash
npm run deploy
# 或：npm run build:cf && npx wrangler deploy --keep-vars
```

`npm run deploy:cf` 只部署、不构建，除非你刚手动构建过，否则不要用。

## 部署后验证

```bash
BASE="https://<实际域名>"
for p in / /login /upload /api/artworks; do
  curl -s -o /dev/null -w "$p %{http_code}\n" "$BASE$p"
done
```

浏览器：首页不白屏、登录可用、上传后首页能看到作品、Console 无 `Invalid API key`。

日志：`npx wrangler tail jinhua-platform`。

## 失败判断

| 现象 | 先查 |
|---|---|
| 白屏/转圈 | 是否用 OpenNext 构建；`wrangler tail` 异常 |
| 构建时 `NEXT_PUBLIC_*` 为 undefined | 构建变量没配，或配了没重新构建 |
| 服务端 500、客户端正常 | 运行时变量没配 |
| 线上旧内容 | 部署没触发；或访问了另一个站点 |
| 上传 413 | 图片超过 10MB；压缩或改直传 |

## 回滚

```bash
npx wrangler deployments list
npx wrangler rollback <deployment-id>
```

或 `git revert <bad-commit>` 后重新部署。不要 force push `main`。

## 收尾

- 更新 `memory/current-state.md` 的部署域名/最近验证。
- 如果是配置变更，写 `docs/40-changes/` 记录。
- 若发现新故障模式，补 runbook 与 `memory/lessons.md`。
