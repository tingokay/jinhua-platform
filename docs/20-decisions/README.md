# 架构决策记录（ADR）

> ADR 记录“为什么这样选”，避免后来者把有意的取舍当成随意代码。
> 影响架构、技术选型、部署方式、数据模型、强制流程的改动，必须新增或更新 ADR。

## 什么时候写

- 引入/替换框架、数据库、部署平台、第三方服务
- 改变数据模型、鉴权方式、环境变量策略
- 改变提交/发布/回滚流程
- 做了一个“看起来反直觉但有意为之”的决定

## 怎么写

1. 复制 [`TEMPLATE.md`](TEMPLATE.md) 为 `NNNN-<kebab-slug>.md`，编号递增。
2. 状态只能是：`proposed` / `accepted` / `superseded` / `deprecated`。
3. 至少写清：背景、决策、后果、备选方案。
4. 如果推翻旧决策，不要删旧文；把旧文状态改为 `superseded`，并在新 ADR 里链接旧文。
5. 在下方索引里登记。

## 索引

| 编号 | 标题 | 状态 | 日期 |
|---|---|---|---|
| [0001](0001-server-side-supabase.md) | 服务端访问 Supabase，而不是浏览器直连 | accepted | 2026-11-29 |
| [0002](0002-cloudflare-opennext.md) | 以 Cloudflare Workers + OpenNext 为部署目标 | accepted | 2026-12-02 |
| [0003](0003-harness-engineering.md) | 建立 Harness 工程框架（文档/记忆/技能/门禁） | accepted | 2026-12-06 |
| [0004](0004-env-only-supabase-config.md) | Supabase 配置只来自环境变量（提议中） | proposed | 2026-12-06 |
