#!/usr/bin/env node
/** 安装 Git 钩子：core.hooksPath=.githooks，并保证可执行。 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, c, git, isGitRepo } from "./lib.mjs";

function runGit(args) {
  return spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
}

if (!isGitRepo()) {
  console.log(
    c.yellow("! 当前目录不是 Git 仓库，跳过钩子安装（npm install 仍会成功）。"),
  );
  process.exit(0);
}

const hooks = ["pre-commit", "commit-msg", "pre-push", "_node.sh"];

try {
  const configured = runGit(["config", "core.hooksPath", ".githooks"]);
  if (configured.status !== 0) {
    throw new Error(configured.stderr || "git config 失败");
  }

  for (const hook of hooks) {
    const hookPath = path.join(ROOT, ".githooks", hook);
    if (!fs.existsSync(hookPath)) {
      throw new Error(`缺少钩子文件：.githooks/${hook}`);
    }
    fs.chmodSync(hookPath, 0o755);
  }

  const current = git(["config", "--get", "core.hooksPath"], {
    allowFailure: true,
  });
  const value = current.status === 0 ? current.stdout.trim() : "";

  if (value !== ".githooks") {
    throw new Error(`core.hooksPath 仍是 ${value || "(空)"}`);
  }

  console.log(c.green("✓ Git 钩子已安装：core.hooksPath=.githooks"));
  console.log(c.dim("  pre-commit / commit-msg / pre-push 已启用"));
} catch (error) {
  console.log(c.yellow(`! 钩子安装失败：${error.message}`));
  console.log(c.dim("  可手动运行 npm run harness:install 重试"));
  // 不要让 npm install 因为钩子安装失败而整体失败。
  process.exit(0);
}
