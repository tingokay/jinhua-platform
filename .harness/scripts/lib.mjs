import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

/* -------------------------------------------------------------------------- */
/* 基础                                                                        */
/* -------------------------------------------------------------------------- */

export function findRepoRoot(start = process.cwd()) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, ".harness", "config.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) {
      throw new Error(
        "找不到仓库根目录（需要 .harness/config.json）。请在仓库内运行。",
      );
    }
    dir = parent;
  }
}

export const ROOT = findRepoRoot();

const useColor = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
const paint = (code) => (value) =>
  useColor ? `\u001b[${code}m${value}\u001b[0m` : String(value);

export const c = {
  red: paint("31"),
  green: paint("32"),
  yellow: paint("33"),
  blue: paint("34"),
  cyan: paint("36"),
  bold: paint("1"),
  dim: paint("2"),
};

export function toPosix(p) {
  return p.split(path.sep).join("/");
}

export function relFromRoot(p) {
  return toPosix(path.relative(ROOT, path.resolve(ROOT, p)));
}

export function readConfig() {
  return JSON.parse(
    fs.readFileSync(path.join(ROOT, ".harness", "config.json"), "utf8"),
  );
}

export function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

export function exists(relPath) {
  return fs.existsSync(path.join(ROOT, relPath));
}

/* -------------------------------------------------------------------------- */
/* Git                                                                         */
/* -------------------------------------------------------------------------- */

export function git(args, { allowFailure = false, input } = {}) {
  const res = spawnSync("git", args, {
    cwd: ROOT,
    encoding: "utf8",
    input,
    maxBuffer: 20 * 1024 * 1024,
  });

  if (res.error) throw res.error;

  if (res.status !== 0 && !allowFailure) {
    const detail = (res.stderr || res.stdout || "").trim();
    throw new Error(
      `git ${args.join(" ")} 失败（exit ${res.status}）${detail ? `：${detail}` : ""}`,
    );
  }
  return res;
}

export function isGitRepo() {
  return git(["rev-parse", "--git-dir"], { allowFailure: true }).status === 0;
}

/** 返回暂存区条目：{ status: 'A'|'M'|'D'|'R', path, oldPath? } */
export function getStagedEntries() {
  const res = git(["diff", "--cached", "--name-status", "-z", "-M"], {
    allowFailure: true,
  });
  if (res.status !== 0) return [];

  const tokens = res.stdout.split("\0");
  const entries = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (!token) continue;
    const code = token[0];

    if (code === "R" || code === "C") {
      const oldPath = tokens[(i += 1)];
      const newPath = tokens[(i += 1)];
      if (newPath) {
        entries.push({
          status: code,
          path: toPosix(newPath),
          oldPath: oldPath ? toPosix(oldPath) : undefined,
        });
      }
      continue;
    }

    if ("AMDTUXB".includes(code)) {
      const filePath = tokens[(i += 1)];
      if (filePath) entries.push({ status: code, path: toPosix(filePath) });
    }
  }

  return entries;
}

/** 读取暂存区里的文件内容（新路径）。 */
export function readStagedFile(relPath) {
  const res = git(["show", `:${relPath}`], { allowFailure: true });
  if (res.status !== 0) return null;
  return res.stdout;
}

/** 读取暂存区文件大小；不存在返回 null。 */
export function getStagedFileSize(relPath) {
  const res = git(["cat-file", "-s", `:${relPath}`], { allowFailure: true });
  if (res.status !== 0) return null;
  const size = Number(res.stdout.trim());
  return Number.isFinite(size) ? size : null;
}

/** 读取某个文件在暂存区的新增行（不包含 diff 头）。 */
export function getStagedAddedLines(relPath) {
  const res = git(
    [
      "diff",
      "--cached",
      "--unified=0",
      "--no-color",
      "--no-ext-diff",
      "--",
      relPath,
    ],
    { allowFailure: true },
  );
  if (res.status !== 0) return [];

  return res.stdout
    .split(/\r?\n/)
    .filter((line) => line.startsWith("+") && !line.startsWith("+++"))
    .map((line) => line.slice(1));
}

/* -------------------------------------------------------------------------- */
/* 路径与 glob                                                                 */
/* -------------------------------------------------------------------------- */

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 把常见 glob 转成正则：`*` 不跨目录，`**` 跨目录。 */
export function globToRegExp(glob) {
  let source = "^";
  for (let i = 0; i < glob.length; i += 1) {
    const char = glob[i];
    if (char === "*") {
      if (glob[i + 1] === "*") {
        i += 1;
        if (glob[i + 1] === "/") {
          i += 1;
          source += "(?:.*/)?";
        } else {
          source += ".*";
        }
      } else {
        source += "[^/]*";
      }
    } else if (char === "?") {
      source += "[^/]";
    } else {
      source += escapeRegExp(char);
    }
  }
  source += "$";
  return new RegExp(source);
}

export function matchesAny(relPath, patterns) {
  const normalized = toPosix(relPath);
  return patterns.some((pattern) => {
    let p = String(pattern).trim();
    if (!p) return false;
    if (p.startsWith("./")) p = p.slice(2);
    if (p.endsWith("/")) p += "**";
    return globToRegExp(p).test(normalized);
  });
}

export function isExempt(relPath, config) {
  return matchesAny(relPath, config.exemptFromChangeRecord || []);
}

export function isChangeDocPath(relPath, config) {
  const normalized = toPosix(relPath);
  const prefix = `${config.changeDir.replace(/\/$/, "")}/`;
  if (!normalized.startsWith(prefix)) return false;
  const base = normalized.slice(prefix.length);
  return /^\d{4}-\d{2}-\d{2}-.+\.md$/.test(base);
}

/* -------------------------------------------------------------------------- */
/* Frontmatter 与变更记录                                                      */
/* -------------------------------------------------------------------------- */

function unquote(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function parseFrontmatter(text) {
  const normalized = text.replace(/^\uFEFF/, "");
  if (!normalized.startsWith("---\n") && !normalized.startsWith("---\r\n")) {
    return { data: null, body: normalized, error: "缺少 frontmatter（文件开头需要 ---）" };
  }

  const lines = normalized.split(/\r?\n/);
  let end = -1;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === "---") {
      end = i;
      break;
    }
  }
  if (end === -1) {
    return { data: null, body: normalized, error: "frontmatter 没有结束标记 ---" };
  }

  const data = {};
  let currentKey = null;

  for (let i = 1; i < end; i += 1) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith("#")) continue;

    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      const raw = kv[2].trim();
      if (raw === "") {
        data[currentKey] = [];
      } else if (raw.startsWith("[") && raw.endsWith("]")) {
        data[currentKey] = raw
          .slice(1, -1)
          .split(",")
          .map((item) => unquote(item))
          .filter(Boolean);
      } else {
        data[currentKey] = unquote(raw);
      }
      continue;
    }

    const listItem = line.match(/^\s*-\s+(.*)$/);
    if (listItem && currentKey) {
      if (!Array.isArray(data[currentKey])) {
        data[currentKey] = data[currentKey]
          ? [String(data[currentKey])]
          : [];
      }
      data[currentKey].push(unquote(listItem[1]));
    }
  }

  return {
    data,
    body: lines.slice(end + 1).join("\n"),
    error: null,
  };
}

export function normalizeScope(value) {
  const values = Array.isArray(value) ? value : [value];
  return values
    .flatMap((item) => String(item ?? "").split(","))
    .map((item) => item.trim())
    .filter(Boolean);
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateChangeDoc(relPath, text, config) {
  const errors = [];
  const warnings = [];
  const parsed = parseFrontmatter(text);

  if (parsed.error) {
    return { ok: false, errors: [parsed.error], warnings, data: null, scope: [] };
  }

  const { data, body } = parsed;

  for (const field of config.requiredFrontmatter || []) {
    if (!(field in data)) errors.push(`frontmatter 缺少必填字段：${field}`);
  }

  if (data.title !== undefined) {
    if (typeof data.title !== "string" || !data.title.trim()) {
      errors.push("title 不能为空");
    } else if (/^<.*>$/.test(data.title.trim())) {
      errors.push("title 仍是模板占位符");
    }
  }

  if (data.date !== undefined) {
    if (!isValidDate(String(data.date))) {
      errors.push(`date 必须是 YYYY-MM-DD 且为有效日期：${data.date}`);
    }
  }

  const fileMatch = path.basename(relPath).match(/^(\d{4}-\d{2}-\d{2})-(.+)\.md$/);
  if (!fileMatch) {
    errors.push(`文件名必须是 YYYY-MM-DD-<slug>.md，当前：${path.basename(relPath)}`);
  } else if (data.date && fileMatch[1] !== String(data.date)) {
    errors.push(
      `文件名日期（${fileMatch[1]}）与 frontmatter date（${data.date}）不一致`,
    );
  }

  if (data.status !== undefined) {
    if (!(config.allowedStatuses || []).includes(String(data.status))) {
      errors.push(
        `status 必须是 ${(config.allowedStatuses || []).join(" / ")}，当前：${data.status}`,
      );
    }
    if (String(data.status) === "draft") {
      warnings.push("变更记录状态仍是 draft；提交前请改成 done");
    }
  }

  if (data.author !== undefined) {
    if (typeof data.author !== "string" || !data.author.trim()) {
      errors.push("author 不能为空");
    } else if (/^<.*>$/.test(data.author.trim())) {
      errors.push("author 仍是模板占位符");
    }
  }

  const scope = normalizeScope(data.scope);
  if (scope.length === 0) {
    errors.push("scope 不能为空（逗号分隔的路径或 glob）");
  }
  if (scope.includes("**") || scope.includes("*")) {
    warnings.push("scope 过宽（* 或 **），建议写具体路径");
  }

  for (const section of config.requiredSections || []) {
    const re = new RegExp(`^##\\s+${escapeRegExp(section)}\\s*$`, "m");
    const match = body.match(re);
    if (!match) {
      errors.push(`正文缺少章节：## ${section}`);
      continue;
    }
    const start = (match.index ?? 0) + match[0].length;
    const rest = body.slice(start);
    const next = rest.search(/^##\s+/m);
    const content = (next === -1 ? rest : rest.slice(0, next)).trim();
    if (!content) errors.push(`章节「${section}」没有内容`);
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    data,
    scope,
    body,
  };
}

export function listChangeDocs(config) {
  const dir = path.join(ROOT, config.changeDir);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => /^\d{4}-\d{2}-\d{2}-.+\.md$/.test(name))
    .sort()
    .map((name) => ({
      name,
      path: path.posix.join(config.changeDir.replace(/\/$/, ""), name),
    }));
}

export function buildChangeIndex(config) {
  const rows = listChangeDocs(config).map(({ name, path: relPath }) => {
    let data = {};
    try {
      data = parseFrontmatter(readText(relPath)).data ?? {};
    } catch {
      data = {};
    }
    const title = String(data.title ?? name).replace(/\|/g, "\\|");
    return {
      date: String(data.date ?? name.slice(0, 10)),
      title,
      status: String(data.status ?? "unknown"),
      name,
    };
  });

  rows.sort(
    (a, b) => b.date.localeCompare(a.date) || b.name.localeCompare(a.name),
  );

  const lines = [
    "| 日期 | 变更 | 状态 |",
    "|---|---|---|",
    ...rows.map(
      (row) => `| ${row.date} | [${row.title}](${row.name}) | ${row.status} |`,
    ),
  ];
  return lines.join("\n");
}

export function replaceMarkedBlock(content, block, startMarker, endMarker) {
  const start = content.indexOf(startMarker);
  const end = content.indexOf(endMarker);
  if (start === -1 || end === -1 || end < start) return null;
  return (
    content.slice(0, start + startMarker.length) +
    "\n" +
    block +
    "\n" +
    content.slice(end)
  );
}

/* -------------------------------------------------------------------------- */
/* Markdown 文件与链接                                                         */
/* -------------------------------------------------------------------------- */

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  ".open-next",
  ".wrangler",
  "out",
  "build",
  "coverage",
]);

export function walkMarkdownFiles() {
  const files = [];

  function walk(relPath) {
    const absolute = path.join(ROOT, relPath);
    if (!fs.existsSync(absolute)) return;
    const stat = fs.statSync(absolute);
    if (stat.isDirectory()) {
      const base = path.basename(relPath);
      if (SKIP_DIRS.has(base)) return;
      for (const entry of fs.readdirSync(absolute).sort()) {
        walk(toPosix(path.join(relPath, entry)));
      }
      return;
    }
    if (relPath.endsWith(".md")) files.push(toPosix(relPath));
  }

  for (const root of [
    "README.md",
    "AGENTS.md",
    "CLAUDE.md",
    "CHANGELOG.md",
    "docs",
    "memory",
    ".dsh",
    ".harness",
  ]) {
    walk(root);
  }

  return [...new Set(files)].sort();
}

function stripFencedCode(text) {
  let inFence = false;
  return text
    .split("\n")
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return "";
      }
      return inFence ? "" : line;
    })
    .join("\n");
}

export function checkMarkdownLinks(files) {
  const errors = [];
  const linkPattern =
    /!?\[[^\]]*\]\(\s*(?:<([^>]+)>|([^)\s]+))(?:\s+["'][^"']*["'])?\s*\)/g;

  for (const relPath of files) {
    let text;
    try {
      text = readText(relPath);
    } catch {
      continue;
    }

    const stripped = stripFencedCode(text);
    const dir = path.dirname(path.join(ROOT, relPath));
    const seen = new Set();

    for (const match of stripped.matchAll(linkPattern)) {
      let destination = (match[1] || match[2] || "").trim();
      if (!destination) continue;
      if (/^(https?:|mailto:|tel:|data:|javascript:|#)/i.test(destination)) {
        continue;
      }

      destination = destination.split("#")[0].split("?")[0];
      if (!destination) continue;

      try {
        destination = decodeURIComponent(destination);
      } catch {
        // 保持原样
      }

      const absolute = path.resolve(dir, destination);
      const key = `${relPath}->${destination}`;
      if (seen.has(key)) continue;
      seen.add(key);

      if (!fs.existsSync(absolute)) {
        const line = stripped.slice(0, match.index).split("\n").length;
        errors.push(`${relPath}:${line} 链接目标不存在：${destination}`);
      }
    }
  }

  return errors;
}

/* -------------------------------------------------------------------------- */
/* 密钥与体积                                                                  */
/* -------------------------------------------------------------------------- */

function isCodePath(relPath) {
  return (
    /^(app|src)\//.test(relPath) ||
    /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(relPath)
  );
}

export function scanSecretsInText(text, relPath, config) {
  const errors = [];
  const warnings = [];
  const lines = text.split(/\r?\n/);

  for (const rule of config.secretPatterns || []) {
    let regex;
    try {
      regex = new RegExp(rule.regex, "i");
    } catch {
      continue;
    }
    lines.forEach((line, index) => {
      if (regex.test(line)) {
        errors.push({
          name: rule.name,
          file: relPath,
          line: index + 1,
        });
      }
    });
  }

  for (const rule of config.warnPatterns || []) {
    if (rule.codeOnly && !isCodePath(relPath)) continue;
    let regex;
    try {
      regex = new RegExp(rule.regex, "i");
    } catch {
      continue;
    }
    lines.forEach((line, index) => {
      if (regex.test(line)) {
        warnings.push({
          name: rule.name,
          file: relPath,
          line: index + 1,
        });
      }
    });
  }

  return { errors, warnings };
}

export function checkEnvFile(relPath) {
  const base = path.basename(relPath);
  if (/^\.env(\.|$)/.test(base) && !/\.example$/.test(base)) {
    return `禁止提交环境变量文件：${relPath}（请放到 .env.example）`;
  }
  if (base === ".dev.vars") {
    return `禁止提交 .dev.vars：${relPath}（请放到 .dev.vars.example）`;
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/* 输出                                                                        */
/* -------------------------------------------------------------------------- */

export function printIssues({ errors = [], warnings = [] } = {}) {
  for (const warning of warnings) {
    const location = warning.file
      ? ` ${c.dim(`${warning.file}${warning.line ? `:${warning.line}` : ""}`)}`
      : "";
    console.log(`${c.yellow("!")} ${warning.name || warning}${location}`);
  }
  for (const error of errors) {
    const location = error.file
      ? ` ${c.dim(`${error.file}${error.line ? `:${error.line}` : ""}`)}`
      : "";
    console.log(`${c.red("✖")} ${error.name || error}${location}`);
  }
}

export function printSummary(errors, warnings) {
  if (errors.length === 0) {
    console.log(
      `${c.green("✓")} 通过${warnings.length ? `（${warnings.length} 条提醒）` : ""}`,
    );
    return;
  }
  console.log(
    `${c.red(`✖ ${errors.length} 个错误`)}${warnings.length ? `，${warnings.length} 条提醒` : ""}`,
  );
}
