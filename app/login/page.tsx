"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../src/utils/supabase/client";

type Mode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const result =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    setLoading(false);

    if (result.error) {
      setMessage(result.error.message);
      return;
    }

    router.replace("/");
    router.refresh();
  }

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

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium">邮箱</span>

            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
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
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={6}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              placeholder="至少 6 位"
              className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-stone-900"
            />
          </label>

          {message && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-stone-950 px-4 py-3 font-medium text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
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
            setMessage("");
          }}
          className="mt-6 text-sm text-stone-600 underline underline-offset-4 hover:text-stone-950"
        >
          {mode === "login" ? "还没有账户？去注册" : "已有账户？去登录"}
        </button>
      </div>
    </main>
  );
}