"use server";

import { redirect } from "next/navigation";
import { createClient } from "../../src/utils/supabase/server";

export type AuthState = { error?: string };

export async function submitAuth(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const mode = formData.get("mode") === "register" ? "register" : "login";

  if (!email || !password) {
    return { error: "请填写邮箱和密码" };
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return { error: "登录服务暂时不可用，请稍后再试" };
  }

  let result;
  try {
    result =
      mode === "register"
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
  } catch {
    return { error: "暂时无法连接服务器，请稍后再试" };
  }

  if (result.error) {
    return { error: result.error.message };
  }

  if (mode === "register" && !result.data?.session) {
    return { error: "注册成功，请先到邮箱完成验证，再回来登录" };
  }

  redirect("/");
}
