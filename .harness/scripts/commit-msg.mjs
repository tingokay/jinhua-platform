#!/usr/bin/env node
/**
 * commit-msg：Conventional Commits + Change-Doc trailer。
 * 只要有受管的代码/配置在本次提交里，就必须带 Change-Doc，且文件已暂存。
 */
import fs from "node:fs";
import {
  c,
  getStagedEntries,
  isChangeDocPath,
  isExempt,
  printIssues,
  readConfig,
  readStagedFile,
  validateChangeDoc,
} from "./lib.mjs";

const config = readConfig();
const messageFile = process.argv[2];

if (!messageFile || !fs.existsSync(messageFile)) {
  console.error(c.red("✖ commit-msg：找不到提交信息文件。"));
  process.exit(1);
}

const raw = fs.readFileSync(messageFile, "utf8");
const cleaned = [];
for (const line of raw.split(/\r?\n/)) {
  if (line.startsWith("# ------------------------ >8")) break;
  if (line.startsWith("#")) continue;
  cleaned.push(line);
}

const message = cleaned.join("\n").trim();
const subject = message.split("\n").find((line) => line.trim())?.trim() ?? "";

const errors = [];
const warnings = [];

const conventional =
  /^(feat|fix|docs|refactor|chore|test|ci|perf|style|build|revert)(\([^)]+\))?!?: .{2,}$/;

if (!subject) {
  errors.push("提交信息为空");
} else if (!conventional.test(subject)) {
  errors.push(
    `提交信息首行不符合 Conventional Commits：${subject}`,
  );
  errors.push(
    "示例：feat(upload): 支持 WebP 上传 / fix(auth): 修复 Cookie 未写入",
  );
} else if (subject.length > 100) {
  warnings.push(`提交信息首行 ${subject.length} 字符，建议 <= 100`);
}

if (/^WIP\b/i.test(subject)) {
  errors.push("提交信息不要以 WIP 开头；未完成的改动请用 draft 变更记录");
}

const entries = getStagedEntries();
const managed = entries.filter((entry) => !isExempt(entry.path, config));

if (managed.length > 0) {
  const trailers = [...message.matchAll(/^Change-Doc:\s*(\S+)\s*$/gim)].map(
    (match) => match[1].trim(),
  );

  if (trailers.length === 0) {
    errors.push("本次提交包含受管代码/配置，但缺少 Change-Doc trailer");
    errors.push(
      `请在提交信息末尾加一行：Change-Doc: ${config.changeDir}/YYYY-MM-DD-<slug>.md`,
    );
  } else if (trailers.length > 1) {
    errors.push("一次提交只能有一个 Change-Doc trailer");
  } else {
    const trailer = trailers[0].replace(/^\.\//, "");
    const stagedPaths = new Set(entries.map((entry) => entry.path));

    if (!isChangeDocPath(trailer, config)) {
      errors.push(
        `Change-Doc 路径必须位于 ${config.changeDir}/ 且形如 YYYY-MM-DD-<slug>.md：${trailer}`,
      );
    } else if (!stagedPaths.has(trailer)) {
      errors.push(`Change-Doc 指向的文件不在本次暂存区：${trailer}`);
    } else {
      const text = readStagedFile(trailer);
      if (text === null) {
        errors.push(`无法读取 Change-Doc：${trailer}`);
      } else {
        const result = validateChangeDoc(trailer, text, config);
        errors.push(...result.errors.map((item) => `${trailer}：${item}`));
        warnings.push(...result.warnings.map((item) => `${trailer}：${item}`));
      }
    }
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
  console.error(c.red("✖ commit-msg 未通过：提交被拒绝。"));
  console.error(
    c.dim(`提交信息文件：${messageFile}`),
  );
  process.exit(1);
}

console.log(
  `${c.green("✓")} commit-msg 通过${
    uniqueWarnings.length ? `（${uniqueWarnings.length} 条提醒）` : ""
  }`,
);
