# 金花艺术平台 · 上线清单

> 历史快照（Netlify 时期），归档于 2026-12-06。Netlify 已不是当前目标；
> 当前部署见 [`../10-runbooks/deploy-cloudflare.md`](../10-runbooks/deploy-cloudflare.md)。

## 一、已经完成（不用再动）

- [x] 首页改为服务端渲染：数据在 Netlify 服务器上查，浏览器不再直连 Supabase
- [x] 登录/注册改为 Server Action：认证在服务端完成
- [x] 修正 Supabase 项目 URL：旧值 `nawlqwhgiebrctrdgei`（19 位）→ 新值 `nawlqwhgiebrctrtdgei`（20 位）
- [x] 本地 `npm run build` 构建通过
- [x] 代码已提交到 git，commit `7549624`

## 二、还需要你做三件事（按顺序）

### 第 1 步：推送代码到 GitHub

在本机终端执行：

```bash
cd ~/Desktop/jinhua-platform && git push origin main
```

会弹出 GitHub 登录窗口。如果使用 token：
- 用户名：你的 GitHub 用户名
- 密码：Personal Access Token（GitHub → Settings → Developer settings → Personal access tokens，勾选 `repo` 权限）

推送成功后 Netlify 会自动开始构建。

### 第 2 步：Supabase 开启数据表权限

打开 Supabase Dashboard → 左侧 **SQL Editor** → New query → 粘贴执行：

```sql
grant select on table public.artworks to anon, authenticated;
```

如果希望登录后能发布作品，再执行：

```sql
grant insert, update, delete on table public.artworks to authenticated;
```

说明：你之前设置的 RLS 策略 `using(true)` 是行级规则，但表级 GRANT 是另一道门。没有 GRANT，请求会在 RLS 策略执行前就被拒绝，报 `permission denied for table artworks`。

### 第 3 步：Netlify 更新环境变量并重新部署

1. 打开 Netlify → 你的站点 `jinhua-platform` → **Site configuration** → **Environment variables**
2. 编辑 `NEXT_PUBLIC_SUPABASE_URL`，改为：
   ```
   https://nawlqwhgiebrctrtdgei.supabase.co
   ```
3. 打开 **Deploys** → **Trigger deploy** → **Deploy site**

`NEXT_PUBLIC_*` 变量在构建时会被写进产物，所以必须重新构建，只改变量不重建不会生效。

## 三、验证

三件事都做完后：

1. 打开 https://jinhua-platform.netlify.app
2. 首页应显示作品网格，或显示“还没有作品”（如果表里确实空着）
3. 若仍显示“作品加载失败”，按错误文字判断：
   - `permission denied for table artworks` → 第 2 步的 SQL 没执行成功
   - `Failed to fetch` 或域名无法解析 → 第 3 步的环境变量没更新或没重新部署
   - 页面仍是旧版（标题是“金花独立艺术平台”）→ 第 1 步的 push 没成功

## 四、本次改动的文件（供参考）

| 文件 | 改动内容 |
|---|---|
| `app/page.tsx` | 客户端组件 → 服务端组件，直接查询 artworks |
| `app/login/page.tsx` | 改用 `useActionState` + Server Action |
| `app/login/actions.ts` | 新增：服务端登录/注册逻辑，写入 cookie |
| `next.config.ts` | 移除 `cacheComponents` 等实验配置，避免构建问题 |
| `.env.local` | URL 修正为 20 位 ref（已被 gitignore，不会推送） |
