# 本地开发

> 目标：从零到能在本机打开 `/`、`/login`、`/upload`，并跑通一次校验。
> 最后核对：2026-12-06。

## 前置条件

| 项 | 要求 | 检查 |
|---|---|---|
| Node.js | 20.x（当前验证 20.18.0） | `node -v` |
| npm | 10.x | `npm -v` |
| Git | 任意近期版本 | `git --version` |
| Supabase 项目 | 可访问的 URL + anon/publishable key | 见 [`supabase.md`](supabase.md) |

> 本仓库 `.npmrc` 设置了 `legacy-peer-deps=true`，这是为了兼容 OpenNext / Next 的 peer 依赖。不要随意删除。

## 第一次启动

```bash
# 1. 安装依赖（会自动执行 prepare，安装 Git 钩子）
npm install

# 2. 配置本地环境变量
cp .env.example .env.local
# 编辑 .env.local，填入真实的 Supabase URL 和 anon key
# 注意：URL 的 project ref 是 20 位，少一位会得到“域名不存在”

# 3. 启动
npm run dev
```

打开 <http://localhost:3000>。

## 环境变量

`.env.local`（已被 gitignore，不会提交）：

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<20位-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable/anon key>
```

`.dev.vars`（仅本地 `wrangler dev` 用，已被 gitignore）：

```bash
NEXTJS_ENV=development
```

> 当前代码在 `src/utils/supabase/{client,server}.ts` 里内置了 fallback URL/key，所以变量缺失也可能“看起来能跑”。这会让环境配错被掩盖，计划移除，见 [ADR-0004](../20-decisions/0004-env-only-supabase-config.md)。

## 常用命令

| 命令 | 说明 |
|---|---|
| `npm run dev` | Next.js 开发服务器 |
| `npm run build` | 标准生产构建 |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run verify` | harness + lint + typecheck（提交前推荐） |
| `npm run harness:verify` | 只跑知识库/变更记录/技能/链接/密钥校验 |
| `npm run harness:doctor` | 检查 Git 钩子与环境是否就绪 |
| `npm run build:cf` | OpenNext 构建（Cloudflare 产物） |
| `npm run preview` | OpenNext 构建 + 本地 Workers 运行时 |

## 本机验证 Workers 运行时

Cloudflare 线上跑的是 workerd，不是 Node。改动服务端代码后，建议至少跑一次：

```bash
npm run preview
```

它会先 `opennextjs-cloudflare build`，再 `wrangler dev`。若只在 `npm run dev` 下正常、Workers 下异常，优先看「部署」runbook 的兼容性小节。

## 目录速查

```text
app/                 页面与 Server Actions
src/utils/supabase/  Supabase 客户端
docs/                知识库
memory/              当前状态与经验
.harness/            校验脚本
```

## 常见问题

| 现象 | 处理 |
|---|---|
| `ERESOLVE unable to resolve dependency tree` | 确认 `.npmrc` 存在；执行 `npm install --legacy-peer-deps` |
| 依赖版本与 `package.json` 不一致 | 删除 `node_modules`、`.next`、`.open-next` 后重装（见历史记录） |
| 端口 3000 被占用 | `npm run dev -- -p 3001` |
| 首页作品加载失败 | 先看 [`troubleshooting.md`](troubleshooting.md)，多为 URL 少一位、GRANT 缺失或网络问题 |
| `/upload` 上传大图失败 | `next.config.ts` 的 `serverActions.bodySizeLimit` 为 10MB；超过请压缩 |
| 首页图片 404 | 当前工作区有一份未提交的改版引用了 `/art1.jpg` 等不存在的文件；确认你运行的是哪份代码 |

## 本地完成的定义

- [ ] `npm run verify` 通过
- [ ] `/`、`/login`、`/upload` 均能打开
- [ ] 能完成一次注册/登录
- [ ] 登录后能上传一张图片，并在首页看到
- [ ] 如果改了服务端代码，`npm run preview` 也能跑通

## 相关文档

- [Supabase 配置](supabase.md)
- [Cloudflare 部署](deploy-cloudflare.md)
- [排障手册](troubleshooting.md)
- [变更交付技能](../../.dsh/skills/change-delivery/SKILL.md)
