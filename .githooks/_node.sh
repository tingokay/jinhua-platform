#!/usr/bin/env bash
# 被 pre-commit / commit-msg / pre-push source。
# 目的：Git GUI 客户端（GitHub Desktop 等）的 PATH 往往很窄，
# 直接 exec node 会找不到命令；这里显式找几个常见位置。
set -euo pipefail

NODE_BIN=""
for candidate in "${NODE_BIN:-}" node /usr/local/bin/node /opt/homebrew/bin/node "$HOME/.volta/bin/node" "$HOME/.asdf/shims/node"; do
  if [ -n "$candidate" ] && command -v "$candidate" >/dev/null 2>&1; then
    NODE_BIN="$(command -v "$candidate")"
    break
  fi
done

if [ -z "$NODE_BIN" ]; then
  echo "✖ 找不到 node。请安装 Node 20.19+（推荐 22 LTS），或把 node 加入 PATH。" >&2
  exit 1
fi

export NODE_BIN
