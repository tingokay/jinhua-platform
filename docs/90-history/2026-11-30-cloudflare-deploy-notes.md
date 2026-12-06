# Cloudflare Workers 部署配置说明（jinhua-platform）

> 历史快照（2026-11-30），归档于 2026-12-06。
> 其中 `next.config.ts` 片段、依赖版本、`observability` 配置与当前仓库已不一致；
> 当前操作请看 [`../10-runbooks/deploy-cloudflare.md`](../10-runbooks/deploy-cloudflare.md)。

## 一、为什么白屏/转圈

两个原因叠加：

1. 项目原本是给 Netlify 用的 Next.js Node 服务（`next build`），Cloudflare Workers 跑的是 workerd 运行时，没有适配器就无法执行 Node 版服务端代码，请求挂起 → 转圈/白屏。
2. `NEXT_PUBLIC_*` 变量在 `next build` 时就被烘进产物。如果只在 Workers 的运行时变量里填了、构建时（Build variables）没有，产物里就是 `undefined`，页面渲染失败。

本项目已按 `@opennextjs/cloudflare`（官方当前推荐方案，next-on-pages 已退役）改造完成，并在本地 Workers 运行时验证：首页 / /upload /login 均 HTTP 200，SSR 正常。

---

## 二、已生成/修改的文件

| 文件 | 作用 |
|---|---|
| `wrangler.jsonc`（新增） | Worker 入口 `.open-next/worker.js`、静态资源、nodejs_compat、self binding |
| `open-next.config.ts`（新增） | OpenNext 适配器配置（本项目无 ISR，用最小化配置） |
| `next.config.ts`（修改） | 末尾加 `initOpenNextCloudflareForDev()` |
| `package.json`（修改） | 加 `@opennextjs/cloudflare`、`wrangler` 依赖及 preview/deploy/upload 脚本 |
| `.dev.vars`（新增） | 本地 Workers 开发的 `NEXTJS_ENV=development` |
| `public/_headers`（新增） | 静态资源长期缓存 |
| `.gitignore`（修改） | 忽略 `.open-next/`、`.wrangler/`、`.dev.vars` |

### wrangler.jsonc

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "jinhua-platform",
  "main": ".open-next/worker.js",
  "compatibility_date": "2024-12-30",
  "compatibility_flags": [
    "nodejs_compat",
    "global_fetch_strictly_public"
  ],
  "assets": {
    "directory": ".open-next/assets",
    "binding": "ASSETS"
  },
  "services": [
    {
      "binding": "WORKER_SELF_REFERENCE",
      "service": "jinhua-platform"
    }
  ],
  "observability": {
    "enabled": true
  }
}
```

注意：`name` 和 `services[0].service` 必须一致，且与你 Cloudflare 里的 Worker 名一致。如果后台 Worker 名叫别的（比如 jinhua-art），两处都要改成那个名字。

### open-next.config.ts

```ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
```

### next.config.ts（完整）

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

// OpenNext Cloudflare：让 next dev 本地开发时能对接 Cloudflare 运行时与绑定
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
```

### package.json（完整）

```json
{
  "name": "jinhua-platform",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "preview": "opennextjs-cloudflare build && wrangler dev",
    "deploy": "opennextjs-cloudflare build && wrangler deploy",
    "upload": "opennextjs-cloudflare build && wrangler versions upload",
    "cf-typegen": "wrangler types --env-interface CloudflareEnv cloudflare-env.d.ts"
  },
  "dependencies": {
    "@opennextjs/cloudflare": "^1.20.19",
    "@supabase/ssr": "^0.12.7",
    "@supabase/supabase-js": "^2.109.0",
    "axios": "^1.21.1",
    "next": "16.4.6",
    "react": "19.3.0",
    "react-dom": "19.3.0"
  },
  "devDependencies": {
    "@tailwindcss/turbopack": "4.3.3",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.4.6",
    "tailwindcss": "4.3.3",
    "wrangler": "^4.169.1",
    "typescript": "^5"
  }
}
```

---

## 三、Cloudflare 后台设置（关键）

进入 Workers & Pages → 你的 Worker → Settings → Build。

### Build command

```
npx opennextjs-cloudflare build
```

这个命令会依次执行：next build → 打包成 workerd 可执行的 Worker → 产出 `.open-next/worker.js` 和静态资源。**不要填 `npm run build`**（那只是普通 next build，产物 Workers 用不了）。

### Deploy command

```
npx wrangler deploy
```

这是默认值，留空也可以。Workers Builds 会用它上传 `.open-next/worker.js`。版本化部署可改用 `npx wrangler versions upload`。

### Root directory

如果仓库根目录就是项目根（package.json 在根），留空。

### 环境变量（两处都要填！）

这是最容易漏的一步。`NEXT_PUBLIC_*` 必须同时存在于「构建时」和「运行时」：

1. Settings → Build → **Build variables and secrets**（构建时可见，用于把值烘进产物）：
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://nawlqwhgiebrctrtdgei.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = （你的 publishable key）

2. Settings → **Variables & Secrets**（运行时可见，服务端代码读取）：
   - 同样把上面两个变量填一遍

只填第 2 处 → 构建时拿不到 → 产物里是 undefined → 白屏。只填第 1 处 → 客户端 OK，但服务端渲染读不到 → 报错。**两处都要填。**

如果用 `wrangler deploy` 从命令行部署且变量只在后台填，加 `--keep-vars` 防止被覆盖：

```
opennextjs-cloudflare deploy -- --keep-vars
```

---

## 四、部署步骤

1. 把改动提交并推送到 GitHub（Cloudflare Workers Builds 监听的分支）：

```bash
cd ~/Desktop/jinhua-platform
git add wrangler.jsonc open-next.config.ts next.config.ts package.json package-lock.json .gitignore public/_headers
git commit -m "feat: 接入 OpenNext Cloudflare Workers 部署"
git push origin main
```

`.dev.vars` 已在 .gitignore 中不会被提交（里面无密钥，只是本地开发开关）。`.env.local` 同样被忽略，Supabase 密钥只在 Cloudflare 后台填。

2. 在 Cloudflare 后台按第三节设置 Build command / Deploy command / 两处环境变量。

3. 推送后 Workers Builds 自动构建部署，约 1-2 分钟。

4. 验证：
   - 首页能看到「独立艺术家的作品现场」
   - `/upload`、`/login` 正常打开
   - 浏览器 Console 无 `undefined` 相关错误

---

## 五、本地验证命令（可选）

```bash
npm run preview   # opennextjs-cloudflare build && wrangler dev
```

本地 Workers 运行时与线上一致，可提前发现问题。本机验证结果（2026-11-30）：首页 / /upload /login 均 HTTP 200，SSR 输出正常。

---

## 六、版本兼容性

- Next.js 16.4.6：兼容（OpenNext 1.20.x 要求 >=16.4.5）
- @opennextjs/cloudflare 1.20.19（2026-11 发布）
- wrangler 4.169.1
- 不要加 `export const runtime = "edge"`（OpenNext 不支持），本项目没有用到。
