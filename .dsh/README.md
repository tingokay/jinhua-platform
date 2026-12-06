# DSH 项目技能

本目录是 DeepSeek Harness（DSH）扫描的项目级技能根：

```text
.dsh/skills/<kebab-name>/SKILL.md
```

DSH 启动时会扫描 `<projectRoot>/.dsh/skills`，把 `name` / `description` 放进技能目录，按需加载正文。技能名必须是 kebab-case，且与目录名一致。

## 当前技能

| 技能 | 什么时候用 |
|---|---|
| [`change-delivery`](skills/change-delivery/SKILL.md) | 任何代码/配置变更，提交前 |
| [`deploy-cloudflare`](skills/deploy-cloudflare/SKILL.md) | 部署、改 wrangler/OpenNext 配置、线上构建异常 |
| [`supabase-ops`](skills/supabase-ops/SKILL.md) | 改表/桶/RLS/Auth，或权限/连接报错 |
| [`incident-triage`](skills/incident-triage/SKILL.md) | 白屏、404、500、登录/上传失败 |
| [`knowledge-maintenance`](skills/knowledge-maintenance/SKILL.md) | 变更后更新文档、ADR、记忆、索引 |

## 新增技能

1. 建目录 `.dsh/skills/<name>/`。
2. 写 `SKILL.md`，frontmatter 至少包含：
   ```yaml
   ---
   name: <kebab-name>
   description: <一句话说明何时使用；写清触发场景>
   ---
   ```
3. 正文写“怎么做”，不要复制整篇 runbook；用相对链接指向 `docs/`。
4. 运行 `npm run harness:verify` 校验（名称、描述、链接）。
5. 在 `docs/40-changes/` 写变更记录（如果同时改了代码/配置）。

> 技能是给 Agent 的“操作手册”，不是给人看的宣传页。保持短、可执行、有失败处理。
