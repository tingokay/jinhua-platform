# 依赖修复 + Cloudflare 部署最终清单（2026-12-02）

> 历史快照，归档于 2026-12-06。当前依赖/构建说明见
> [`../10-runbooks/local-development.md`](../10-runbooks/local-development.md) 与 [`../00-overview/architecture.md`](../00-overview/architecture.md)。

## 一、已修复内容（本机已验证通过）

### 根本原因
`.npmrc`（`legacy-peer-deps=true`）之前存在，但 node_modules 里装的是**旧版本残留**：
- next 实际 15.0.3（package.json 要 15.5.29）
- tailwindcss 实际 3.4.19（package.json 要 4.3.5）→ 所以报 `Can't resolve 'tailwindcss'`
- react/react-dom 实际 19.3.0（package.json 要 19.2.0）

重装后版本已全部对齐，`npm run build` 和 `npx opennextjs-cloudflare build` 均通过。

### 修复的 3 个代码问题
1. `eslint.config.mjs`：eslint-config-next@15.5 用传统 eslintrc 格式，不能直接展开 → 改用 `FlatCompat`（需 `@eslint/eslintrc` 依赖，已加进 devDependencies）
2. `src/utils/supabase/server.ts`：`setAll(cookiesToSet)` 缺类型 → 加 `CookieToSet[]` 类型（TS 严格模式报错）
3. 首页 `<img>` 的 ESLint 警告：无害，可忽略

---

## 二、可直接复制的终端命令

### 本地修复（在 jinhua-platform 目录执行）
```bash
cd ~/Desktop/jinhua-platform
npm install --legacy-peer-deps
npm run dev
```

### 干净重装（如果上面还报错，用这个）
```bash
cd ~/Desktop/jinhua-platform
rm -rf node_modules package-lock.json .next .open-next
npm install --legacy-peer-deps
npm run build
```

### 本地验证 Cloudflare 构建
```bash
cd ~/Desktop/jinhua-platform
npx opennextjs-cloudflare build
npx wrangler deploy --dry-run --outdir /tmp/cf-dryrun
```

---

## 三、Cloudflare 后台 Build 设置

因为有 `.npmrc`（legacy-peer-deps=true），Cloudflare 自动安装依赖时会自动带该参数，无需在命令里重复写。

- **Build command**：
  ```
  npx opennextjs-cloudflare build
  ```
- **Deploy command**：
  ```
  npx wrangler deploy
  ```

如果后台安装阶段仍报 ERESOLVE（个别情况是 Cloudflare 忽略 .npmrc），把 Build command 改成显式安装：
```
npm install --legacy-peer-deps && npx opennextjs-cloudflare build
```

---

## 四、环境变量（两处都要填）

1. Settings → Build → **Build variables and secrets**（构建时烘进产物）：
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://nawlqwhgiebrctrtdgei.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `sb_publishable_gm5S3shM9f7vleleIFPEYg_p7pvw9Bh`

2. Settings → **Variables & Secrets**（运行时服务端读取）：
   - 同样两个变量再填一遍

> 注意：当前 `app/page.tsx` 把 Supabase URL 和 Key 硬编码在源码里，不依赖环境变量也能拉取数据。但登录/上传页走服务端 client，依赖这两个变量，所以仍必须填。

---

## 五、配置文件核对结论

### open-next.config.ts ✅ 正确
```ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
export default defineCloudflareConfig({});
```
本项目无 ISR，最小化配置即可。

### wrangler.jsonc ✅ 正确（name 需与后台 Worker 名一致）
```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "jinhua-platform",
  "main": ".open-next/worker.js",
  "compatibility_date": "2024-12-30",
  "compatibility_flags": ["nodejs_compat", "global_fetch_strictly_public"],
  "assets": { "directory": ".open-next/assets", "binding": "ASSETS" },
  "services": [{ "binding": "WORKER_SELF_REFERENCE", "service": "jinhua-platform" }]
}
```
已用 `wrangler deploy --dry-run` 验证：读取 50 个静态资源、两个 binding（WORKER_SELF_REFERENCE、ASSETS）均正常。若后台 Worker 名不是 `jinhua-platform`，把 `name` 和 `services[0].service` 两处同步改成实际名字。

### package.json（最终版，已验证版本组合）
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
    "build:cf": "opennextjs-cloudflare build",
    "preview": "opennextjs-cloudflare build && wrangler dev",
    "deploy": "opennextjs-cloudflare build && wrangler deploy",
    "deploy:cf": "wrangler deploy",
    "cf-typegen": "wrangler types --env-interface CloudflareEnv cloudflare-env.d.ts"
  },
  "dependencies": {
    "@supabase/ssr": "^0.5.2",
    "@supabase/supabase-js": "^2.119.2",
    "next": "15.5.29",
    "react": "19.2.0",
    "react-dom": "19.2.0"
  },
  "devDependencies": {
    "@eslint/eslintrc": "^3.3.1",
    "@opennextjs/cloudflare": "1.20.19",
    "@tailwindcss/postcss": "4.3.5",
    "@types/node": "^20.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "eslint": "^9.0.0",
    "eslint-config-next": "15.5.29",
    "postcss": "^8.5.0",
    "rclone.js": "0.6.6",
    "tailwindcss": "4.3.5",
    "typescript": "^5.0.0",
    "wrangler": "4.170.0"
  }
}
```

版本兼容性（`@opennextjs/cloudflare@1.20.19` 的 peerDependencies 要求）：
- `next >=15.5.29 <16` → 15.5.29 ✅
- `wrangler ^4.148.0` → 4.170.0 ✅
- `rclone.js ^0.6.6` → 0.6.6 ✅

---

## 六、推送代码触发部署
```bash
cd ~/Desktop/jinhua-platform
git add -A
git commit -m "fix: 修复依赖冲突与 ESLint/TS 配置，兼容 Cloudflare 构建"
git push origin main
```
（push 需 GitHub 凭据，如弹登录窗请手动完成）
