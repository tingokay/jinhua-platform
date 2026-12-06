# Supabase 配置与运维

> 范围：Auth、Postgres 表 `artworks`、Storage bucket `artworks`、RLS/GRANT。
> 最后核对：2026-12-06。线上实际 schema 以 Supabase Dashboard 为准。

## 项目标识

- 项目 ref：`nawlqwhgiebrctrtdgei`（**20 位**；旧文档里少一位的 `nawlqwhgiebrctrdgei` 是错的）
- API URL：`https://nawlqwhgiebrctrtdgei.supabase.co`
- Dashboard：Supabase → 对应项目 → Table Editor / SQL Editor / Storage / Authentication

> 不要把 `service_role` key 写进代码、文档或聊天记录。需要高权限操作时，用 Dashboard SQL Editor。

## 已知数据结构

**表 `public.artworks`**

| 列 | 用途 |
|---|---|
| `id` | 主键（uuid） |
| `title` | 作品标题 |
| `image_url` | Storage 公开 URL |
| `user_id` | 上传者 `auth.users.id` |
| `created_at` | 创建时间（首页倒序） |

**Storage bucket `artworks`**：公开读；文件路径为 `<userId>/<timestamp>-<uuid8>.<ext>`。

## 权限：两道门都要开

Supabase 的权限检查顺序大致是：表级 `GRANT` → RLS 策略。两者缺一不可。

### 1. 表级 GRANT

在 SQL Editor 执行（幂等，可重复）：

```sql
grant select on table public.artworks to anon, authenticated;
grant insert, update, delete on table public.artworks to authenticated;
```

只做 `select` 时，匿名访客能看首页；登录用户要上传还需要 `insert`。

### 2. RLS 策略

策略是行级规则，**不能替代 GRANT**。当前线上策略以 Dashboard 为准；新增策略时遵循“最小权限 + 只操作自己的行”：

```sql
-- 示例：登录用户只能写自己的作品
alter table public.artworks enable row level security;

-- 若不存在则创建（重复执行前先确认策略名）
create policy "artworks_insert_own"
on public.artworks for insert
to authenticated
with check (auth.uid() = user_id);

create policy "artworks_select_public"
on public.artworks for select
to anon, authenticated
using (true);
```

> 修改策略前先 `select * from pg_policies where tablename = 'artworks';` 看清现状，避免覆盖或重复创建。

## Storage

### 验证 bucket 是否真的存在

**不要**用匿名 key 调 `GET /storage/v1/bucket/artworks` 判断。匿名角色无权看桶元数据，会误报 `Bucket not found`。

正确方法：请求一个公开对象路径。

```bash
# 桶存在但没有这个对象 → 返回 NoSuchKey / Object not found
curl -s -o /dev/null -w "%{http_code}\n" \
  "$NEXT_PUBLIC_SUPABASE_URL/storage/v1/object/public/artworks/probe.jpg"

# 桶不存在 → 返回 Bucket not found / NoSuchBucket
```

### 建桶与策略

- 推荐在 Dashboard → Storage → New bucket 创建，名称 `artworks`，勾选 public。
- 上传策略至少允许 `authenticated` 在 `artworks/<自己的 uid>/...` 下 insert。
- 生产环境应限制 MIME 类型与文件大小（例如 5–10MB），并在应用层也校验。

## Auth

- 当前使用邮箱 + 密码。
- 若开启“邮箱验证”，注册后不会立刻有 session，代码会提示用户先去邮箱验证。
- Supabase 的 Redirect URL / Site URL 要与实际域名一致，否则邮件链接会跳错。
- 当前没有密码重置、OAuth、MFA；不要假设已经具备。

## 连通性检查

```bash
# health 接口（不需要 key 也能看到服务是否可达）
curl -s -o /dev/null -w "%{http_code}\n" "$NEXT_PUBLIC_SUPABASE_URL/auth/v1/health"

# 带 anon key 查询表（应返回 200 或空数组，而不是 401/403）
curl -s "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/artworks?select=id&limit=1" \
  -H "apikey: $NEXT_PUBLIC_SUPABASE_ANON_KEY" \
  -H "Authorization: Bearer $NEXT_PUBLIC_SUPABASE_ANON_KEY"
```

在中国大陆网络下，浏览器直连 `*.supabase.co` 可能被重置；本项目因此把访问放到服务端（见 [ADR-0001](../20-decisions/0001-server-side-supabase.md)）。本地 curl 不通不代表线上 Worker 不通，反之亦然。

## 常见错误对照

| 错误 | 含义 | 处理 |
|---|---|---|
| `permission denied for table artworks` | 缺表级 GRANT（或 RLS 拒绝） | 执行 GRANT；再查策略 |
| `Bucket not found`（匿名列桶时） | 多半是权限问题，不一定是桶不存在 | 用公开对象路径验证 |
| `Invalid API key` / `No API key found` | URL 与 key 不匹配，或 key 有空格/换行 | 重新从 Dashboard 复制 |
| `Failed to fetch` / 域名无法解析 | URL 少一位、网络被阻断、DNS 被代理接管 | 核对 20 位 ref；用 health 接口测 |
| `new row violates row-level security policy` | 有 GRANT 但 RLS 的 `with check` 不通过 | 检查 `auth.uid()` 与 `user_id` |
| 注册成功但没有 session | 开启了邮箱验证 | 去邮箱点确认链接，或调整 Auth 设置 |

## 变更数据库的流程

1. 在 `docs/40-changes/` 建变更记录，写清 SQL、影响、回滚。
2. 在 SQL Editor 先 `begin; ... rollback;` 预演，或在测试项目验证。
3. 执行后把“当前 schema/策略”的变化同步到本文件。
4. 如果改变了数据模型，更新 [`../00-overview/architecture.md`](../00-overview/architecture.md)。
5. 绝不把密钥写进变更记录。

## 相关文档

- [架构：数据模型](../00-overview/architecture.md)
- [排障手册](troubleshooting.md)
- [Supabase 运维技能](../../.dsh/skills/supabase-ops/SKILL.md)
