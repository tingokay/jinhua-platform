---
name: supabase-ops
description: Use when changing the Supabase schema, storage bucket, RLS policies, or auth settings for jinhua-platform, or when debugging permission denied, invalid API key, bucket not found, or failed-to-fetch errors.
---

# Supabase 运维

> 完整配置与 SQL 见 [`docs/10-runbooks/supabase.md`](../../../docs/10-runbooks/supabase.md)。

## 安全底线

- `service_role` key **绝不能**出现在客户端、仓库、日志或聊天记录里。
- 高权限操作只在 Supabase Dashboard SQL Editor 做。
- 改 schema/策略前先在测试项目或事务里预演。
- 任何 schema/策略变更都要有 `docs/40-changes/` 记录。

## 快速核对

```bash
# 服务是否可达
curl -s -o /dev/null -w "%{http_code}\n" "$NEXT_PUBLIC_SUPABASE_URL/auth/v1/health"

# 带 anon key 查表（200/[] 正常，401/403 看 key/GRANT/RLS）
curl -s "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/artworks?select=id&limit=1" \
  -H "apikey: $NEXT_PUBLIC_SUPABASE_ANON_KEY" \
  -H "Authorization: Bearer $NEXT_PUBLIC_SUPABASE_ANON_KEY"
```

- project ref 必须是 **20 位**。
- 表级 `GRANT` 与 RLS 是两道门，缺一不可。

## 已知结构

- 表 `public.artworks`：`id`, `title`, `image_url`, `user_id`, `created_at`
- bucket `artworks`：公开读；上传路径 `<userId>/<timestamp>-<uuid8>.<ext>`

## 常见错误

| 错误 | 处理 |
|---|---|
| `permission denied for table artworks` | `grant select ... to anon, authenticated;` + 登录用户 `insert/update/delete`；再查 RLS |
| `new row violates row-level security policy` | 检查 `with check (auth.uid() = user_id)` |
| `Invalid API key` | URL/key 不匹配或有空白；重新复制 |
| `Bucket not found`（匿名列桶） | 用公开对象路径验证；很可能是权限不是桶缺失 |
| `Failed to fetch` | URL 少一位 / 网络阻断；用 health 接口确认 |
| 注册成功但无 session | 开启了邮箱验证；去邮箱确认或调整 Auth 设置 |

## 改策略的步骤

1. `select * from pg_policies where tablename = 'artworks';` 看现状。
2. 在 SQL Editor 用 `begin; ... rollback;` 预演。
3. 执行后重跑首页/上传验证。
4. 更新 runbook 的“当前 schema/策略”描述。
5. 写变更记录（SQL、影响、回滚）。

## 不要做

- 用匿名 key 的“列桶失败”判断桶不存在。
- 为了“先跑通”把 RLS 全关、把 service_role 塞进前端。
- 直接在生产表上 `drop`/`truncate` 而不备份。
