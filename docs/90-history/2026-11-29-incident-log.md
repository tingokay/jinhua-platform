# 金花艺术平台报错排查记录（2026-11-29）

> 历史快照，归档于 2026-12-06。当前排障请用 [`../10-runbooks/troubleshooting.md`](../10-runbooks/troubleshooting.md)。
> 本文保留当时的试错过程，包括后来被证明走偏的判断；不要把它当作当前事实。

> 本文记录今晚为修正「登录页报错 / Netlify 部署后 /upload 报错」所做的全部尝试，
> 包括后来被证明走偏的判断，按时间顺序整理。

## 一、起点

用户在 Netlify 部署艺术平台，链接 GitHub 后登录页持续报错；多次改代码、换 Vercel / Cloudflare 均无效。
本地项目路径：`/Users/hello/Desktop/jinhua-platform`，仓库 `tingokay/jinhua-platform`。

## 二、第一轮：定位 Supabase 连接失败

| 尝试 | 结果 |
|---|---|
| 检查本机到 `supabase.co` 连通性 | `SSL_ERROR_SYSCALL`，HTTP 000 |
| 检查本机到 `jinhua-platform.netlify.app` | HTTP 200，正常 |
| 检查 DNS | 被代理软件接管，返回 `198.18.0.x` 假 IP |
| 用海外代理服务验证项目域名 | 主站可访问，但具体项目域名不通 |
| 对比项目 ref 长度 | 发现 `nawlqwhgiebrctrdgei` 只有 **19 位**；Supabase 项目 ref 固定 20 位 |

**关键发现 1**：Project URL 少一位字符，域名在 DNS 层面不存在。这解释了为什么改 key、改路径、改 DNS、改 hosts、换平台全都无效——大家都在连一个不存在的地址。

用户提供正确 URL：`https://nawlqwhgiebrctrtdgei.supabase.co`（20 位）。
验证：health 接口返回正常响应，数据接口连通。

**关键发现 2**：连通后暴露 `permission denied for table artworks`。
原因：RLS 策略（`using(true)`）和表级 GRANT 是两回事，策略放开 ≠ 有表权限。需执行 `grant select on table public.artworks to anon, authenticated;`。

## 三、第二轮：代码架构改造（服务端化）

考虑用户在中国大陆，浏览器直连 `*.supabase.co` 常被重置，改为服务端执行：

- `app/page.tsx`：客户端直连 → async Server Component，由服务器查 artworks
- `app/login/page.tsx` + 新建 `app/login/actions.ts`：改为 Server Action，服务端完成认证并写 cookie
- `next.config.ts`：移除 `cacheComponents`、`agentFeedback`、`partialPrefetching` 等实验配置
- `.env.local`：URL 修正为 20 位 ref（文件被 gitignore，未推送）
- `npm run build` 通过，首页路由标记为 `ƒ`（服务端动态渲染）

提交 `7549624`。因本机无 GitHub 凭据，push 由用户在终端手动完成。
另生成 `DEPLOY_CHECKLIST.md`，列出 push / Supabase 授权 / Netlify 改变量三步。

## 四、第三轮：上传页开发

先探测现状：

- 表字段确认为 `id, title, image_url, user_id, created_at`（`author_id` 不存在）
- 匿名角色无 INSERT 权限；登录用户走 `authenticated` 角色
- 项目无 middleware，上传页用服务端 `getUser()` 读登录态

新增文件：

- `app/upload/actions.ts`：Server Action，读取登录用户 → 上传图片到 `artworks` 桶 → 取公开链接 → 连同标题和用户 ID 写表 → `redirect("/")`
- `app/upload/page.tsx`：客户端 UI，标题输入、选图、本地预览、错误提示

配套改动：

- `next.config.ts` 增加 `experimental.serverActions.bodySizeLimit = "10mb"`
  （踩坑：Next.js 16 中 `serverActions` 必须放在 `experimental` 下，写顶层会报错；默认 1MB 装不下图片）
- 首页 header 加「发布作品」入口

提交 `744aeb1`，构建通过，`/upload` 路由生成。
用户要求「教我自己填代码」，随后提供了两个文件的完整代码、逐行要点说明和数据流图。

## 五、第四轮：`/upload` 页面 404 排查

用户截图显示 Netlify 错误页。做的验证：

| 检查项 | 结果 |
|---|---|
| 普通请求 / no-cache / 随机参数 | HTTP 200 |
| 模拟浏览器完整请求头 | HTTP 200，返回完整中文表单 |
| 客户端导航 RSC 请求 | 307 → 跟随重定向后 200 |
| JS chunk 资源 | HTTP 200 |
| 直连 / 代理两种网络 | 均 HTTP 200 |
| service worker / 自定义重定向 | 无 |

发现 `/upload` 响应头 `age: 1633`（缓存 27 分钟），首页 `age: 1`，判断为 Netlify CDN 各边缘节点缓存不一致。

新增 `netlify.toml`，设置 `Cache-Control: public, max-age=0, must-revalidate` 禁止 HTML 长时间缓存。
提交 `2426f1a`（曾误写 `publish = ".next"`，后立即 amend 去掉，避免与 Netlify Next.js 插件冲突）。

## 六、第五轮：发现是两个不同站点

用户提供 Netlify 后台截图（21:24），发现之前的排查方向错了：

| | 用户打开的站点 | 实际修复的站点 |
|---|---|---|
| 地址 | `jinhua-art.netlify.app` | `jinhua-platform.netlify.app` |
| 类型 | 静态站点（另有一套代码） | Next.js 应用 |
| `/upload` | 404 | 200 |
| 状态 | 团队欠费，生产部署暂停，最后部署 11/27 | 正常部署 |

即用户一直在访问另一个项目的地址，与缓存无关。

随后用户问「jinhua-platform 在哪里」——是在 Supabase 里找这个名字。
澄清三个平台命名不同：GitHub 仓库 `tingokay/jinhua-platform`、Netlify 网站 `jinhua-platform.netlify.app`、Supabase 项目 `jinhua-art`（仅一个项目）。
用 OCR 读取截图状态栏确认 ref 为 `nawlqwhgiebrctrtdgei`，与 `.env.local` 一致。

## 七、第六轮：建桶反复报错

用户多次执行建桶 SQL 均报 `policy ... already exists`（错误 42710）。
当时的解释：SQL Editor 把整个脚本当单个事务，末尾策略报错导致整段回滚，因此桶建不上。
应对：提供带 `drop policy if exists` 的幂等 SQL；后又建议改用 Supabase 界面 New bucket 绕开 SQL。

用户截图显示界面建桶报 `Failed to create bucket: The resource already exists`。

**最终发现（重要修正）**：桶从一开始就存在。此前用匿名 key 调 `GET /storage/v1/bucket/artworks` 返回 `Bucket not found`、
列桶返回 `[]`，是**匿名 key 无权查看桶元数据**，并非桶不存在。正确验证方式是请求公开对象路径：

- `object/public/artworks/某张图.jpg` → `Object not found` / `NoSuchKey`：**桶存在**，只是没这张图
- `object/public/不存在的桶/某张图.jpg` → `Bucket not found` / `NoSuchBucket`：才是真不存在

实测结果确认 `artworks` 桶存在且公开。`policy already exists` 同理，策略也早已建好。
结论：这一轮的建桶和 SQL 操作都是不必要的，起因是验证方法错误。

## 八、当前状态

已完成：

- Supabase URL 修正、服务端架构改造、上传页开发与部署
- `artworks` 桶、Storage 策略、表权限均已就绪
- 代码已推送至 `2426f1a`，Netlify 已部署

未完成 / 遗留：

- 用户最后截图（22:56）显示 `jinhua-platform.netlify.app/upload` 仍为 "This page couldn't load"
- 按用户要求，本轮不再继续排查

## 九、改动文件清单

| 文件 | 改动 |
|---|---|
| `app/page.tsx` | 改为 Server Component，加发布作品入口 |
| `app/login/page.tsx` | 改为 Server Action 登录表单 |
| `app/login/actions.ts` | 新建，服务端认证 |
| `app/upload/page.tsx` | 新建，上传 UI |
| `app/upload/actions.ts` | 新建，上传逻辑 |
| `next.config.ts` | 清理实验配置，加 bodySizeLimit |
| `netlify.toml` | 新建，禁止 HTML 缓存 |
| `.env.local` | URL 修正为 20 位 ref（本地，未推送） |
| `DEPLOY_CHECKLIST.md` | 新建，上线清单 |
| `TROUBLESHOOTING_LOG.md` | 本文 |
