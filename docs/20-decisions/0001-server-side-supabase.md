# ADR-0001：服务端访问 Supabase，而不是浏览器直连

- 状态：accepted
- 日期：2026-11-29
- 决策者：项目维护者
- 关联：[2026-11-29 事故记录](../90-history/2026-11-29-incident-log.md)

## 背景

项目最初在浏览器里用 `@supabase/supabase-js` 直接请求 `*.supabase.co`。在中国大陆网络下，这类请求经常被重置或无法完成，表现为 `Failed to fetch`、首页空白、登录失败。

同时，浏览器直连意味着：

- anon key 与项目 URL 必须暴露在客户端（可以接受，但配置错误时排查困难）
- RLS/GRANT 的细微差异直接变成用户可见错误
- 无法利用服务端日志定位问题

## 决策

所有对 Supabase 的数据访问默认走服务端：

- 首页：async Server Component 查询
- 登录/注册：Server Action 调用 `signInWithPassword` / `signUp`，`@supabase/ssr` 写 Cookie
- 上传：Server Action 校验 `getUser()`，写 Storage 与表
- 只读接口：Route Handler 在服务端查询

浏览器端 `src/utils/supabase/client.ts` 保留，但只用于确实需要浏览器 SDK 的场景；当前首页/登录/上传都不依赖它。

## 后果

**正面**

- 避开大陆网络对 Supabase 域名的直接阻断
- 服务端可统一处理错误文案、日志、重试
- 密钥与项目 URL 集中在服务端配置

**负面 / 代价**

- 页面无法静态导出，必须有可运行 Next.js 服务端的托管环境
- 每次请求多一跳，需关注冷启动/延迟
- Cookie 写入只能在 Server Action / Route Handler，Server Component 内是只读的
- 本地和线上环境变量必须一致，否则行为不同

**需要持续维护的事**

- 环境变量两处配置（构建时/运行时）
- Server Action 错误处理与日志
- 如果未来引入浏览器直传（大文件），需重新评估网络与权限

## 备选方案

| 方案 | 为什么不选 |
|---|---|
| 浏览器直连 Supabase | 大陆网络不稳定；错误不可控 |
| 独立 API 服务器代理 | 多一套部署与鉴权，当前规模不值得 |
| 使用 Edge Middleware 代理 | 仍需服务端运行时；OpenNext 下收益有限 |

## 复审条件

- 目标用户主要在境外，且浏览器直连稳定
- 引入大文件直传/CDN，需要客户端直连 Storage
- 迁移到自带服务端能力的托管平台
