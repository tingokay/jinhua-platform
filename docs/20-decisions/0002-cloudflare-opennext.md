# ADR-0002：以 Cloudflare Workers + OpenNext 为部署目标

- 状态：accepted
- 日期：2026-12-02
- 决策者：项目维护者
- 关联：[部署 runbook](../10-runbooks/deploy-cloudflare.md)、[历史部署笔记](../90-history/2026-11-30-cloudflare-deploy-notes.md)

## 背景

项目先后尝试过 Vercel、Netlify、Cloudflare：

- Vercel：注册触发风控，无法完成部署
- Netlify：免费额度耗尽，部署暂停；且存在两个相似站点（`jinhua-art` / `jinhua-platform`）导致排障方向错误
- Cloudflare：免费额度充足，但 Next.js SSR 需要额外适配，早期直接部署导致白屏/转圈

项目需要一个**免费或低成本、能跑 Next.js 服务端**的托管环境。

## 决策

使用 Cloudflare Workers + `@opennextjs/cloudflare` 作为当前部署目标：

- 构建：`opennextjs-cloudflare build` → `.open-next/worker.js` + `.open-next/assets`
- 运行时：workerd，开启 `nodejs_compat`
- 版本锁定：Next 15.5.29、OpenNext 1.20.19、wrangler 4.170.0
- Worker 名：`jinhua-platform`（与 `wrangler.jsonc` 一致）
- 构建与运行时变量两处配置

## 后果

**正面**

- 免费额度足够当前验证阶段
- 与 GitHub 集成，推送即部署
- 边缘节点对境外访问友好
- 回滚通过 deployment id 完成

**负面 / 代价**

- 与 OpenNext/Cloudflare 版本强耦合，升级需同步验证
- Next 版本被 peer 依赖限制（当前 15.5.29）
- 环境变量两处配置，漏一处就白屏
- workerd 与 Node 运行时存在差异，不能假设所有 Node API 可用
- 中国大陆访问速度与稳定性不保证

**需要持续维护的事**

- 跟随 OpenNext 的兼容性说明升级
- 保持 `wrangler.jsonc` 的 Worker 名与后台一致
- 每次部署后跑验证清单
- 关注 Cloudflare 免费额度与限制

## 备选方案

| 方案 | 为什么不选 |
|---|---|
| Netlify | 免费额度耗尽；历史配置仍在但不再作为目标 |
| Vercel | 注册风控，无法继续 |
| Node VPS（Render/Railway/阿里云） | 更可控，但需要备案/运维/成本；作为备选保留 |
| 静态导出 | 与服务端访问 Supabase 的决策冲突 |

## 复审条件

- Cloudflare 持续出现无法绕过的 SSR 问题
- 需要长连接、复杂后台任务、原生 Node 模块
- 月活/流量超出免费额度，成本模型变化
- 境内正式经营需要备案与国内节点
