# ADR-0004：Supabase 配置只来自环境变量（提议中）

- 状态：proposed（尚未实施）
- 日期：2026-12-06
- 决策者：待确认
- 关联：[架构](../00-overview/architecture.md)、[本地开发](../10-runbooks/local-development.md)

## 背景

`src/utils/supabase/client.ts` 与 `server.ts` 目前这样写：

```ts
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://<project-ref>.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "<publishable-key>";
```

这是为了在 Cloudflare 后台变量被 `wrangler deploy` 覆盖时仍能运行而加的兜底。但它带来几个问题：

1. **配置错误被掩盖**：变量拼错、没配、Key 轮换后，应用仍用旧值“看起来正常”，直到某天彻底失败。
2. **密钥硬编码**：虽然是公开的 anon/publishable key，但它不应成为代码的一部分；轮换需要改代码并发版。
3. **环境不可区分**：本地、预览、生产无法安全地指向不同 Supabase 项目。
4. **安全审计噪音**：任何密钥扫描都会命中，掩盖真正的 secret 泄漏。

## 决策（提议）

移除代码内的 fallback，改为：

- 只从 `process.env.NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` 读取
- 缺少变量时**启动即失败**，返回清晰错误（例如“缺少 NEXT_PUBLIC_SUPABASE_URL”）
- 在构建时做一次校验，避免把坏配置发到线上
- 本地用 `.env.local`，Cloudflare 用构建变量 + 运行时变量
- anon key 仍然是公开值，不视为 secret；目标是可轮换、可区分环境

## 后果

**正面**

- 配置错误立即可见，不再“静默用旧值”
- key 轮换只改环境变量，不改代码
- 多环境（本地/预览/生产）可以安全隔离
- 密钥扫描结果更可信

**负面 / 代价**

- 部署时必须确保两处变量都配好，否则直接不可用（这正是我们想要的失败方式）
- 需要一次代码改动 + 部署验证
- 如果有外部脚本依赖“无变量也能跑”，需要同步调整

## 实施步骤（未执行）

1. 新建 `src/utils/supabase/env.ts`，集中读取并校验变量
2. 修改 `client.ts` / `server.ts` 使用该模块
3. 在 `next.config.ts` 构建阶段校验（或提供 `npm run check:env`）
4. 更新 `.env.example`、Cloudflare 文档、本地开发文档
5. 部署到预览环境验证，再上生产
6. 把本 ADR 状态改为 `accepted`，并写变更记录

## 备选方案

| 方案 | 为什么不选 |
|---|---|
| 保留 fallback | 掩盖错误，长期成本更高 |
| 用 `NEXT_PUBLIC_*` 默认值指向生产 | 预览/本地可能误写生产数据 |
| 把 key 放进 Cloudflare Secret | anon key 本来就会暴露给浏览器，Secret 无意义；service_role 才需要 |

## 复审条件

- 决定实施前，确认 Cloudflare/本地都能稳定配置变量
- 如果部署平台支持“构建时变量强制”，可简化运行时校验
