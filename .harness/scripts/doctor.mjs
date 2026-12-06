#!/usr/bin/env node
/** 环境体检：钩子、Node、依赖、环境文件、必需文件。 */
import fs from "node:fs";
import path from "node:path";
import { ROOT, c, exists, git, isGitRepo, readConfig, readText } from "./lib.mjs";

const config = readConfig();
const errors = [];
const warnings = [];
const ok = [];

/* Node -------------------------------------------------------------------- */
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 19)) {
  warnings.push(
    `Node ${process.versions.node} < 20.19；构建可能失败，建议升级到 22 LTS（见 .nvmrc）`,
  );
} else {
  ok.push(`Node ${process.versions.node}`);
}

/* 必需文件 ---------------------------------------------------------------- */
for (const file of config.requiredFiles || []) {
  if (!exists(file)) errors.push(`缺少必需文件：${file}`);
}
if (errors.length === 0) ok.push("知识库结构完整");

/* package.json 脚本 ------------------------------------------------------- */
try {
  const pkg = JSON.parse(readText("package.json"));
  const missing = (config.requiredPackageScripts || []).filter(
    (script) => !pkg.scripts?.[script],
  );
  if (missing.length) errors.push(`package.json 缺少脚本：${missing.join(", ")}`);
  else ok.push("npm 脚本完整");
} catch (error) {
  errors.push(`无法解析 package.json：${error.message}`);
}

/* Git 钩子 ---------------------------------------------------------------- */
if (isGitRepo()) {
  const configured = git(["config", "--get", "core.hooksPath"], {
    allowFailure: true,
  });
  const value = configured.status === 0 ? configured.stdout.trim() : "";
  if (value !== ".githooks") {
    errors.push("Git 钩子未安装；运行 npm run harness:install");
  } else {
    ok.push("Git 钩子已安装（core.hooksPath=.githooks）");
  }

  for (const hook of ["pre-commit", "commit-msg", "pre-push", "_node.sh"]) {
    try {
      fs.accessSync(path.join(ROOT, ".githooks", hook), fs.constants.X_OK);
    } catch {
      errors.push(`钩子不可执行：.githooks/${hook}`);
    }
  }
} else {
  warnings.push("不是 Git 仓库，无法检查钩子");
}

/* 依赖 -------------------------------------------------------------------- */
if (fs.existsSync(path.join(ROOT, "node_modules"))) {
  ok.push("node_modules 存在");
} else {
  warnings.push("node_modules 不存在；运行 npm install");
}

for (const bin of ["node_modules/typescript/bin/tsc", "node_modules/eslint/bin/eslint.js"]) {
  if (!fs.existsSync(path.join(ROOT, bin))) {
    warnings.push(`缺少依赖可执行文件：${bin}（运行 npm install）`);
  }
}

/* 环境变量 ---------------------------------------------------------------- */
const hasEnvLocal =
  fs.existsSync(path.join(ROOT, ".env.local")) ||
  (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
if (hasEnvLocal) {
  ok.push("本地环境变量存在（.env.local 或进程环境）");
} else {
  warnings.push(
    "未发现 .env.local / NEXT_PUBLIC_SUPABASE_*；复制 .env.example 后填写",
  );
}

if (fs.existsSync(path.join(ROOT, ".dev.vars"))) {
  ok.push(".dev.vars 存在（本地 wrangler dev）");
} else {
  warnings.push(".dev.vars 不存在；npm run preview 前可复制 .dev.vars.example");
}

/* 输出 -------------------------------------------------------------------- */
console.log(c.bold("Harness 体检"));
console.log(c.dim(`仓库：${ROOT}`));
console.log("");

for (const item of ok) console.log(`${c.green("✓")} ${item}`);
for (const item of warnings) console.log(`${c.yellow("!")} ${item}`);
for (const item of errors) console.log(`${c.red("✖")} ${item}`);

console.log("");
if (errors.length > 0) {
  console.error(c.red(`✖ 体检未通过：${errors.length} 个错误`));
  process.exit(1);
}
console.log(c.green("✓ 体检通过"));
