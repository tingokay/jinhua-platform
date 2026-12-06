#!/usr/bin/env node
/**
 * pre-commit：代码/配置变更必须有合规的变更记录，并检查 scope、密钥、大文件。
 * 纯文档提交（docs/memory/skills/harness 配置）豁免变更记录。
 */
import path from "node:path";
import {
  c,
  checkEnvFile,
  getStagedAddedLines,
  getStagedEntries,
  getStagedFileSize,
  isChangeDocPath,
  isExempt,
  matchesAny,
  printIssues,
  readConfig,
  readStagedFile,
  scanSecretsInText,
  validateChangeDoc,
} from "./lib.mjs";

const config = readConfig();
const entries = getStagedEntries();

if (entries.length === 0) {
  console.log(c.dim("没有暂存文件，跳过 pre-commit。"));
  process.exit(0);
}

const errors = [];
const warnings = [];

const managed = entries.filter((entry) => !isExempt(entry.path, config));
const changeDocs = entries.filter(
  (entry) => entry.status !== "D" && isChangeDocPath(entry.path, config),
);

if (managed.length > 0) {
  if (changeDocs.length === 0) {
    console.error("");
    console.error(c.red("✖ pre-commit 拒绝提交：缺少变更记录。"));
    console.error("");
    console.error("本次提交包含受管的代码/配置文件：");
    for (const entry of managed) console.error(`  - ${entry.path}`);
    console.error("");
    console.error("请在同一个提交里新增一条变更记录：");
    console.error(
      `  cp ${config.changeDir}/TEMPLATE.md "${config.changeDir}/$(date +%F)-<slug>.md"`,
    );
    console.error("");
    console.error(
      `要求：frontmatter 含 ${(config.requiredFrontmatter || []).join(" / ")}；`,
    );
    console.error(
      `正文含 ${(config.requiredSections || []).map((s) => `## ${s}`).join("、")}。`,
    );
    console.error("详见 AGENTS.md 与 .dsh/skills/change-delivery/SKILL.md。");
    process.exit(1);
  }

  const scopes = [];
  for (const entry of changeDocs) {
    const text = readStagedFile(entry.path);
    if (text === null) {
      errors.push(`无法读取暂存的变更记录：${entry.path}`);
      continue;
    }
    const result = validateChangeDoc(entry.path, text, config);
    errors.push(...result.errors.map((message) => `${entry.path}：${message}`));
    warnings.push(...result.warnings.map((message) => `${entry.path}：${message}`));
    scopes.push(...result.scope);
  }

  const uncovered = managed
    .filter((entry) => !matchesAny(entry.path, scopes))
    .map((entry) => entry.path);

  if (uncovered.length > 0) {
    errors.push("以下受管文件没有被任何变更记录的 scope 覆盖：");
    for (const file of uncovered) errors.push(`  - ${file}`);
    errors.push(
      "请在变更记录的 scope 中补上对应路径或 glob（逗号分隔），例如 app/**, src/**。",
    );
  }
}

for (const entry of entries) {
  if (entry.status === "D") continue;

  const envError = checkEnvFile(entry.path);
  if (envError) errors.push(envError);

  const addedLines = getStagedAddedLines(entry.path);
  if (addedLines.length > 0) {
    const scan = scanSecretsInText(addedLines.join("\n"), entry.path, config);
    for (const issue of scan.errors) {
      errors.push(`${issue.file}（新增行 ${issue.line}）：疑似 ${issue.name}`);
    }
    for (const issue of scan.warnings) {
      warnings.push(`${issue.file}（新增行 ${issue.line}）：${issue.name}`);
    }
  }

  const size = getStagedFileSize(entry.path);
  if (size !== null && size > config.maxFileSizeBytes) {
    const mb = (size / 1024 / 1024).toFixed(2);
    const limit = (config.maxFileSizeBytes / 1024 / 1024).toFixed(0);
    errors.push(`${entry.path} 大小 ${mb}MB，超过上限 ${limit}MB`);
  }
}

const uniqueErrors = [...new Set(errors)];
const uniqueWarnings = [...new Set(warnings)];

if (uniqueErrors.length > 0 || uniqueWarnings.length > 0) {
  console.log("");
  printIssues({ errors: uniqueErrors, warnings: uniqueWarnings });
  console.log("");
}

if (uniqueErrors.length > 0) {
  console.error(c.red("✖ pre-commit 未通过。"));
  console.error(
    c.dim("修复后重新 git add；不要使用 --no-verify 绕过。"),
  );
  process.exit(1);
}

const recordNames = changeDocs.map((entry) => path.basename(entry.path)).join(", ");
console.log(
  `${c.green("✓")} pre-commit 通过：${entries.length} 个文件${
    recordNames ? `，变更记录 ${recordNames}` : ""
  }${uniqueWarnings.length ? `（${uniqueWarnings.length} 条提醒）` : ""}`,
);
