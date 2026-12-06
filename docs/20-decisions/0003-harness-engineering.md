# ADR-0003：建立 Harness 工程框架（文档 / 记忆 / 技能 / 门禁）

- 状态：accepted
- 日期：2026-12-06
- 决策者：项目维护者
- 关联：[Harness 说明](../../.harness/README.md)、[AGENTS.md](../../AGENTS.md)

## 背景

项目在短时间内经历了多轮“修好又坏、换个平台又白屏”的循环，暴露出：

- 文档散落在根目录的 5 个 md + 2 个 docx，内容互相覆盖、有过时结论
- 排障过程只在聊天里，关键教训（20 位 ref、RLS≠GRANT、两个 Netlify 站点）没有被强制复用
- 没有 CI、没有 Git 钩子、没有变更记录，任何一次提交都可能悄悄破坏构建
- AI Agent 每次接手都要重新读代码猜上下文，容易重复踩坑

## 决策

在仓库内建立一套文件化的 Harness 工程框架：

1. **单一入口**：`AGENTS.md` 规定所有 Agent/开发者的阅读顺序与强制流程
2. **知识库**：`docs/` 按“概览 / Runbook / ADR / 产品 / 变更 / 历史”分层
3. **记忆**：`memory/` 保存当前状态、待决问题、经验教训
4. **技能**：`.dsh/skills/<name>/SKILL.md`，DSH 项目级技能，按需加载
5. **变更记录**：任何代码/配置变更必须在同一提交新增 `docs/40-changes/YYYY-MM-DD-*.md`
6. **门禁**：
   - `pre-commit`：变更记录、必填章节、scope 覆盖、密钥、超大文件
   - `commit-msg`：Conventional Commits + `Change-Doc:` trailer
   - `pre-push`：harness 校验 + typecheck
   - CI：harness + lint + typecheck + build
7. **自动安装**：`npm run prepare` 通过 `core.hooksPath=.githooks` 安装钩子
8. **索引**：`npm run harness:index` 生成变更记录索引，`harness:verify` 校验链接与结构

## 后果

**正面**

- 上下文可恢复：新人/Agent 有固定入口
- 变更可审计：每次代码改动都有原因、影响、验证、回滚
- 约束可执行：不是“请大家记得写文档”，而是钩子直接拒绝
- 知识可积累：事故→教训→runbook→skill 形成闭环

**负面 / 代价**

- 每次代码提交多一个 md 文件，短期有摩擦
- 文档需要维护，否则会腐烂（用链接校验和索引降低风险）
- 钩子可能被 `--no-verify` 绕过，需要团队纪律
- 纯文档提交豁免变更记录，边界需要解释

**需要持续维护的事**

- 新增目录/脚本时同步 AGENTS.md 与 docs/README.md
- 定期跑 `npm run harness:verify`，修复失效链接
- 升级 Node/依赖后更新架构文档与 runbook
- 每季度回看 ADR 的复审条件

## 备选方案

| 方案 | 为什么不选 |
|---|---|
| 只用 README | 信息密度不够，无法承载 runbook/ADR/历史 |
| Notion / 外部 Wiki | 容易与代码脱节，Agent 无法直接读取 |
| 只靠 CI 不装本地钩子 | 反馈太晚，坏提交已经进入历史 |
| 强制所有提交都写变更记录 | 文档/排版提交也写记录，摩擦过大；改为代码/配置强制 |

## 复审条件

- 团队规模扩大，需要更细的 CODEOWNERS / PR 模板
- 引入 issue tracker，变更记录可与 issue 关联
- 钩子执行时间影响体验（当前目标 < 10 秒）
