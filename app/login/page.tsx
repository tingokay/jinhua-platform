"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitAuth, type AuthState } from "./actions";

type Mode = "login" | "register";

const initialState: AuthState = {};

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [state, formAction, pending] = useActionState(submitAuth, initialState);

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-16 text-stone-900">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="mb-12 inline-block text-sm tracking-[0.2em] text-stone-500 hover:text-stone-950"
        >
          ← 返回首页
        </Link>

        <h1 className="text-4xl font-semibold tracking-tight">
          {mode === "login" ? "登录" : "创建账户"}
        </h1>

        <p className="mt-3 text-stone-600">
          {mode === "login"
            ? "登录后可以发布和管理你的作品。"
            : "创建账户后即可发布你的艺术作品。"}
        </p>

        <form action={formAction} className="mt-8 space-y-5">
          <input type="hidden" name="mode" value={mode} />

          <label className="block">
            <span className="mb-2 block text-sm font-medium">邮箱</span>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-stone-900"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium">密码</span>
            <input
              type="password"
              name="password"
              required
              minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder="至少 6 位"
              className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-stone-900"
            />
          </label>

          {state.error && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-stone-950 px-4 py-3 font-medium text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending
              ? "处理中…"
              : mode === "login"
                ? "登录"
                : "注册并进入首页"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
          }}
          className="mt-6 text-sm text-stone-600 underline underline-offset-4 hover:text-stone-950"
        >
          {mode === "login" ? "还没有账户？去注册" : "已有账户？去登录"}
        </button>
      </div>
    </main>
  );
}
