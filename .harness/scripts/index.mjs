#!/usr/bin/env node
/** 重新生成 docs/40-changes/README.md 的索引表。 */
import fs from "node:fs";
import path from "node:path";
import {
  ROOT,
  buildChangeIndex,
  c,
  readConfig,
  readText,
  replaceMarkedBlock,
} from "./lib.mjs";

const config = readConfig();
const checkOnly = process.argv.includes("--check");

const indexPath = path.join(ROOT, config.changeIndex);
if (!fs.existsSync(indexPath)) {
  console.error(c.red(`✖ 找不到索引文件：${config.changeIndex}`));
  process.exit(1);
}

const actual = readText(config.changeIndex);
const expectedBlock = buildChangeIndex(config);
const replaced = replaceMarkedBlock(
  actual,
  expectedBlock,
  config.changeIndexStart,
  config.changeIndexEnd,
);

if (replaced === null) {
  console.error(
    c.red(
      `✖ ${config.changeIndex} 缺少索引标记：${config.changeIndexStart} / ${config.changeIndexEnd}`,
    ),
  );
  process.exit(1);
}

if (replaced === actual) {
  console.log(c.green("✓ 变更记录索引已是最新"));
  process.exit(0);
}

if (checkOnly) {
  console.error(c.red("✖ 变更记录索引不是最新；运行 npm run harness:index"));
  process.exit(1);
}

fs.writeFileSync(indexPath, replaced, "utf8");
console.log(c.green(`✓ 已更新 ${config.changeIndex}`));
