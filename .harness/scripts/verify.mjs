#!/usr/bin/env node
/**
 * verify：全量校验知识库、变更记录、技能、链接、密钥、索引、脚本与 Git 钩子。
 * 用于 pre-push、CI、以及手动 `npm run harness:verify`。
 */
import fs from "node:fs";
import path from "node:path";
import {
  ROOT,
  buildChangeIndex,
  c,
  checkEnvFile,
  checkMarkdownLinks,
  exists,
  git,
  isGitRepo,
  listChangeDocs,
  parseFrontmatter,
  printIssues,
  printSummary,
  readConfig,
  readText,
  replaceMarkedBlock,
  scanSecretsInText,
  validateChangeDoc,
  walkMarkdownFiles,
} from "./lib.mjs";

const config = readConfig();
const errors = [];
const warnings = [];

/* 1. 必需文件 ------------------------------------------------------------- */
for (const file of config.requiredFiles || []) {
  if (!exists(file)) errors.push(`缺少必需文件：${file}`);
}

/* 2. package.json 脚本 ---------------------------------------------------- */
try {
  const pkg = JSON.parse(readText("package.json"));
  for (const script of config.requiredPackageScripts || []) {
    if (!pkg.scripts || !pkg.scripts[script]) {
      errors.push(`package.json 缺少脚本：${script}`);
    }
  }
} catch (error) {
  errors.push(`无法解析 package.json：${error.message}`);
}

/* 3. 变更记录 ------------------------------------------------------------- */
const changeDocs = listChangeDocs(config);
if (changeDocs.length === 0) {
  errors.push(`没有任何变更记录：${config.changeDir}/YYYY-MM-DD-*.md`);
}

for (const doc of changeDocs) {
  const text = readText(doc.path);
  const result = validateChangeDoc(doc.path, text, config);
  errors.push(...result.errors.map((message) => `${doc.path}：${message}`));
  warnings.push(...result.warnings.map((message) => `${doc.path}：${message}`));
}

/* 4. 变更记录索引 --------------------------------------------------------- */
if (exists(config.changeIndex)) {
  const actual = readText(config.changeIndex);
  const expected = buildChangeIndex(config);
  const replaced = replaceMarkedBlock(
    actual,
    expected,
    config.changeIndexStart,
    config.changeIndexEnd,
  );

  if (replaced === null) {
    errors.push(
      `${config.changeIndex} 缺少索引标记（${config.changeIndexStart} / ${config.changeIndexEnd}）`,
    );
  } else if (replaced !== actual) {
    errors.push(
      `${config.changeIndex} 的索引不是最新；请运行 npm run harness:index 并提交`,
    );
  }
}

/* 5. 技能 ----------------------------------------------------------------- */
const skillsRoot = path.join(ROOT, config.skillsDir);
if (!fs.existsSync(skillsRoot)) {
  errors.push(`缺少技能目录：${config.skillsDir}`);
} else {
  const skillDirs = fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory());

  if (skillDirs.length === 0) {
    warnings.push(`${config.skillsDir} 下没有任何技能`);
  }

  for (const dir of skillDirs) {
    const skillFile = path.posix.join(config.skillsDir, dir.name, "SKILL.md");
    if (!exists(skillFile)) {
      errors.push(`技能目录 ${dir.name} 缺少 SKILL.md`);
      continue;
    }

    const text = readText(skillFile);
    const parsed = parseFrontmatter(text);
    if (parsed.error) {
      errors.push(`${skillFile}：${parsed.error}`);
      continue;
    }

    const name = String(parsed.data?.name ?? "").trim();
    const description = String(parsed.data?.description ?? "").trim();

    if (!name) {
      errors.push(`${skillFile}：frontmatter 缺少 name`);
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
      errors.push(`${skillFile}：name 必须是 kebab-case：${name}`);
    } else if (name !== dir.name) {
      errors.push(`${skillFile}：name（${name}）必须与目录名（${dir.name}）一致`);
    }

    if (description.length < 10) {
      errors.push(`${skillFile}：description 太短，需要说明何时使用`);
    } else if (description.length > 1024) {
      warnings.push(`${skillFile}：description 超过 1024 字符`);
    }

    if (parsed.body.trim().length < 50) {
      warnings.push(`${skillFile}：正文过短，可能没有可执行步骤`);
    }
  }
}

/* 6. Markdown 链接 -------------------------------------------------------- */
const linkErrors = checkMarkdownLinks(walkMarkdownFiles());
errors.push(...linkErrors);

/* 7. 密钥 / 大文件 / 环境文件（仅跟踪文件） ------------------------------- */
const trackedResult = git(["ls-files", "-z"], { allowFailure: true });
if (trackedResult.status === 0) {
  const tracked = trackedResult.stdout.split("\0").filter(Boolean);
  const warningSeen = new Set();

  for (const relPath of tracked) {
    const envError = checkEnvFile(relPath);
    if (envError) {
      errors.push(envError);
      continue;
    }

    const absolute = path.join(ROOT, relPath);
    let stat;
    try {
      stat = fs.statSync(absolute);
    } catch {
      continue;
    }
    if (!stat.isFile()) continue;

    if (stat.size > config.maxFileSizeBytes) {
      const mb = (stat.size / 1024 / 1024).toFixed(2);
      const limit = (config.maxFileSizeBytes / 1024 / 1024).toFixed(0);
      errors.push(`${relPath} 大小 ${mb}MB，超过上限 ${limit}MB`);
      continue;
    }

    // 超过 1MB 的文本不再逐行扫描，避免 verify 过慢；构建产物本来也不该提交。
    if (stat.size > 1024 * 1024) continue;

    const buffer = fs.readFileSync(absolute);
    if (buffer.includes(0)) continue;

    const scan = scanSecretsInText(buffer.toString("utf8"), relPath, config);
    for (const issue of scan.errors) {
      errors.push(`${issue.file}:${issue.line} 疑似 ${issue.name}`);
    }
    for (const issue of scan.warnings) {
      const key = `${issue.file}:${issue.name}`;
      if (warningSeen.has(key)) continue;
      warningSeen.add(key);
      warnings.push(`${issue.file}:${issue.line} ${issue.name}`);
      if (warningSeen.size >= 10) break;
    }
  }
} else {
  warnings.push("不是 Git 仓库或 git 不可用，跳过密钥扫描");
}

/* 8. Node 版本 ------------------------------------------------------------ */
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 19)) {
  const message = `Node ${process.versions.node} 低于 20.19：Tailwind 4.3.5 的构建可能报 ERR_REQUIRE_ESM；建议升级到 22 LTS（见 .nvmrc）。`;
  if (process.env.CI) errors.push(message);
  else warnings.push(message);
}

/* 9. Git 钩子 ------------------------------------------------------------- */
if (isGitRepo()) {
  const hooksPath = git(["config", "--get", "core.hooksPath"], {
    allowFailure: true,
  });
  const configured =
    hooksPath.status === 0 ? hooksPath.stdout.trim() : "";

  if (configured !== ".githooks" && !process.env.CI) {
    warnings.push(
      "Git 钩子未安装（core.hooksPath != .githooks）；运行 npm run harness:install",
    );
  }

  for (const hook of ["pre-commit", "commit-msg", "pre-push", "_node.sh"]) {
    const hookPath = path.join(ROOT, ".githooks", hook);
    try {
      fs.accessSync(hookPath, fs.constants.X_OK);
    } catch {
      warnings.push(`钩子不可执行：.githooks/${hook}`);
    }
  }
} else {
  warnings.push("不是 Git 仓库，跳过钩子检查");
}

/* 输出 -------------------------------------------------------------------- */
const uniqueErrors = [...new Set(errors)];
const uniqueWarnings = [...new Set(warnings)];

console.log(c.bold("Harness 全量校验"));
console.log(
  c.dim(
    `仓库：${ROOT}\n变更记录：${changeDocs.length} 条　技能：${
      fs.existsSync(skillsRoot)
        ? fs.readdirSync(skillsRoot, { withFileTypes: true }).filter((e) => e.isDirectory()).length
        : 0
    } 个　Markdown：${walkMarkdownFiles().length} 个`,
  ),
);
console.log("");

if (uniqueErrors.length > 0 || uniqueWarnings.length > 0) {
  printIssues({ errors: uniqueErrors, warnings: uniqueWarnings });
  console.log("");
}

printSummary(uniqueErrors, uniqueWarnings);

if (uniqueErrors.length > 0) {
  process.exit(1);
}
