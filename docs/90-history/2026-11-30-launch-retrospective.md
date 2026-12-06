# 项目上线复盘报告（2026-11-30）

> 历史快照。原始文件：[launch-retrospective-2026-11-30.docx](assets/launch-retrospective-2026-11-30.docx)。
> 当前状态与结论见 [`../../memory/current-state.md`](../../memory/current-state.md)；本文保留当时的判断与情绪，不做事后美化。

**日期**：2026-11-30
**当时状态**：核心代码 100% 完成，遭遇部署平台兼容性瓶颈与免费额度危机。

## 一、已完成的“核心伟业”（进度约 90%）

- **架构搭建**：从零构建 Next.js 全栈项目，接入 Supabase。
- **数据库就绪**：建好 `artworks` 表、Storage 桶，打通读写权限（RLS 策略）。
- **核心功能跑通**：本地环境下，服务端渲染首页、登录/注册、上传页逻辑全部写好。
- **代码托管**：使用 GitHub Desktop 推送到云端仓库，实现版本控制。
- **攻克国内网络壁垒**：验证前端直连 Supabase 在国内会被屏蔽，改为服务端拉取（SSR）。

## 二、碰到的“壁”（当时的真实死因分析）

为什么代码没错，却一直白屏或报错？

1. **本地网络屏蔽**：国内宽带和手机流量直接阻断对 `supabase.co` 的请求，本地测试一直 `Failed to fetch`。
2. **Netlify 额度危机**：频繁部署测试，免费 Credits 耗尽，账户被暂停部署，代码无法更新。
3. **Cloudflare 的 SSR 兼容性大坑**：当时 Cloudflare Pages/Workers 对 Next.js SSR 支持差；按建议改代码适配反而导致本地配置冲突，网页白屏转圈。
4. **Vercel 注册风控**：触发 Verification Required，无法完成部署。

## 三、平台真实状态与放弃原因（当时）

| 平台 | 当时状态 | 评价与放弃原因 |
|---|---|---|
| Vercel | 🔴 走不通 | 注册触发严格风控，强制人工审核，阻碍部署 |
| Netlify | 🔴 额度耗尽 | 免费版构建额度用完，无法再部署更新 |
| Cloudflare | 🟡 兼容极差 | 免费额度高，但对 Next.js SSR 支持差，极易白屏，不适合新手死磕 |

## 四、当时的“终极行动指南”

**方案 A：先跑通本地，用局域网给朋友看**

- 恢复本地 `next.config.ts` 为默认状态，不要加 Cloudflare 配置。
- `npm run dev`。
- 手机和电脑连同一 WiFi，用终端里的 `Network: http://192.168.x.x:3000` 访问。

**方案 B：尝试新兴部署平台**

- Render / Railway：支持 Next.js SSR，注册门槛低；绑支付方式可能需要虚拟卡。

**方案 C：回归阿里云/腾讯云（长期商业正解）**

- 长期商业项目最终需要备案、支付、App，国内云是归宿。

## 五、事后修正（2026-12-06 补记）

- Cloudflare 后来通过 `@opennextjs/cloudflare` 完成适配，`/`、`/login`、`/upload` 在本地 Workers 运行时验证为 200；当前以 Cloudflare 为目标，见 [ADR-0002](../20-decisions/0002-cloudflare-opennext.md)。
- Netlify 的两个站点（`jinhua-art` 与 `jinhua-platform`）曾被混淆，是当时排障失败的关键原因之一，见 [事故记录](2026-11-29-incident-log.md)。
- “核心代码 100% 完成”是当时的乐观估计；以今天的标准，缺少详情页、审核、支付、测试与部署稳定性，见 [`project-brief.md`](../00-overview/project-brief.md)。

## 六、可复用的教训

1. 先确认你访问的是哪个站点/哪份代码，再改架构。
2. 平台不可抗力要用“排除法”验证，不要同时改五个变量。
3. 本地能跑 ≠ 线上能跑；运行时差异要单独验证。
4. 免费额度是架构约束，不是无限资源。
5. 把踩坑写进仓库，否则下一次还会踩。
