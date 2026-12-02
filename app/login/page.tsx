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
    <main className="min-h-screen bg-[var(--paper)]">
      {/* 深色题头 */}
      <section className="bg-[var(--charcoal)] px-6 py-16 text-[var(--paper)] md:py-24">
        <div className="mx-auto max-w-[720px]">
          <Link href="/" className="label label-light inline-block transition hover:text-[var(--paper)]">
            ← 返回首页
          </Link>
          <p className="label label-light mt-16">JINHUA · MEMBERS</p>
          <h1 className="serif mt-8 text-[clamp(3rem,9vw,5.5rem)] leading-[1.15]">
            {mode === "login" ? "欢迎回来。" : "一起开始。"}
          </h1>
          <p className="mt-8 max-w-[36rem] leading-[2] text-[rgba(243,238,227,0.7)]">
            {mode === "login"
              ? "登录后可以发布和管理你的作品。"
              : "创建账户后即可发布你的艺术作品。"}
          </p>
        </div>
      </section>

      {/* 表单 */}
      <section className="px-6 py-16 md:py-24">
        <div className="mx-auto max-w-[720px]">
          <form action={formAction} className="space-y-8">
            <input type="hidden" name="mode" value={mode} />

            <label className="block">
              <span className="label mb-3 block">邮箱 / EMAIL</span>
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                className="field"
              />
            </label>

            <label className="block">
              <span className="label mb-3 block">密码 / PASSWORD</span>
              <input
                type="password"
                name="password"
                required
                minLength={6}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder="至少 6 位"
                className="field"
              />
            </label>

            {state.error && (
              <p className="border border-[var(--brick)] bg-[rgba(184,64,44,0.06)] px-4 py-3 text-sm text-[var(--brick)]">
                {state.error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="btn-paper-dark w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>
                {pending ? "处理中…" : mode === "login" ? "登录" : "注册并进入首页"}
              </span>
              <span aria-hidden="true">↗</span>
            </button>
          </form>

          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "register" : "login")}
            className="mt-10 border-b hairline pb-1 text-sm text-[var(--ink-soft)] transition hover:text-[var(--brick)]"
          >
            {mode === "login" ? "还没有账户？去注册" : "已有账户？去登录"}
          </button>
        </div>
      </section>
    </main>
  );
}
